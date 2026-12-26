"""Real local Git races: preserve disjoint work; reject conflicting snapshots."""
import os,pathlib,subprocess,tempfile,unittest,shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
class PublishRace(unittest.TestCase):
 def scenario(self,conflict):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp); real=shutil.which('git')
   def run(args,cwd=root,check=True,env=None):
    return subprocess.run(args,cwd=cwd,check=check,env=env,text=True,capture_output=True)
   run([real,'init','--bare','--initial-branch=main','remote'])
   run([real,'clone',str(root/'remote'),'ours']);a=root/'ours'
   def config(p):
    run([real,'config','user.name','Local test'],p);run([real,'config','user.email','test@example.invalid'],p)
   config(a);(a/'snapshot').write_text('base');run([real,'add','.'],a);run([real,'commit','-m','base'],a);run([real,'push','origin','main'],a)
   run([real,'clone',str(root/'remote'),'other']);b=root/'other';config(b)
   (a/'snapshot').write_text('ours');run([real,'add','.'],a);run([real,'commit','-m','ours'],a)
   (b/('snapshot' if conflict else 'independent')).write_text('other');run([real,'add','.'],b);run([real,'commit','-m','other'],b)
   shim=root/'bin';shim.mkdir();marker=root/'raced'
   # Inject a real remote change precisely between pull and the first push.
   script='#!/bin/bash\nif [ "$1" = push ] && [ ! -e "$RACE_MARKER" ]; then\n touch "$RACE_MARKER"\n "$REAL_GIT" -C "$OTHER_REPO" push origin main >/dev/null 2>&1 || exit 99\nfi\nexec "$REAL_GIT" "$@"\n'
   (shim/'git').write_text(script);(shim/'git').chmod(0o700)
   workflow=(ROOT/'.github/workflows/stuttgart-netz.yml').read_text();start=workflow.index('          for attempt in 1 2 3; do');body='\n'.join(x[10:] for x in workflow[start:].splitlines() if x.strip())
   env=dict(os.environ,PATH=str(shim)+os.pathsep+os.environ['PATH'],RACE_MARKER=str(marker),REAL_GIT=real,OTHER_REPO=str(b))
   result=run(['bash','-e','-c',body],a,check=False,env=env)
   remote=lambda file:run([real,'--git-dir',str(root/'remote'),'show','main:'+file]).stdout
   if conflict:
    self.assertNotEqual(result.returncode,0);self.assertEqual(remote('snapshot'),'other')
   else:
    self.assertEqual(result.returncode,0,result.stderr);self.assertEqual(remote('snapshot'),'ours');self.assertEqual(remote('independent'),'other');self.assertIn('attempt 1',result.stdout)
 def test_disjoint_race_recovers_without_overwrite(self):self.scenario(False)
 def test_conflicting_snapshot_fails_without_overwrite(self):self.scenario(True)
if __name__=='__main__':unittest.main()
