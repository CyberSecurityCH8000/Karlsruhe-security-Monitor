import importlib.util, pathlib, subprocess, tempfile, unittest

spec=importlib.util.spec_from_file_location('publication',pathlib.Path(__file__).parents[1]/'scripts/publish_security_snapshot.py')
publication=importlib.util.module_from_spec(spec);spec.loader.exec_module(publication)

class PublicationTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
  self.root=pathlib.Path(self.temp.name);self.remote=self.root/'remote.git';self.repo=self.root/'runner';self.other=self.root/'other'
  self.git(self.root,'init','--bare',str(self.remote));self.git(self.root,'clone',str(self.remote),str(self.repo))
  self.git(self.repo,'checkout','-b','main')
  for repo in [self.repo]:self.identity(repo)
  (self.repo/'warnings.json').write_text('{"version":0}');(self.repo/'app.txt').write_text('original')
  self.git(self.repo,'add','.');self.git(self.repo,'commit','-m','initial');self.git(self.repo,'push','-u','origin','main')
  self.git(self.root,'clone','-b','main',str(self.remote),str(self.other));self.identity(self.other)
 def git(self,cwd,*args):
  return subprocess.run(['git',*args],cwd=cwd,text=True,capture_output=True,check=True).stdout.strip()
 def identity(self,repo):
  self.git(repo,'config','user.name','Fixture');self.git(repo,'config','user.email','fixture@example.invalid')
 def remote_change(self):
  (self.other/'app.txt').write_text('preserved remote code');(self.other/'warnings.json').write_text('{"version":2}')
  self.git(self.other,'add','.');self.git(self.other,'commit','-m','concurrent source and data');self.git(self.other,'push','origin','main')
 def read_remote(self,path):
  return self.git(self.root,'--git-dir='+str(self.remote),'show','main:'+path)
 def test_racing_push_recaptures_on_latest_source_without_overwriting_code(self):
  (self.repo/'warnings.json').write_text('{"version":1}');calls=[]
  def refresh(work):
   calls.append(work);self.assertEqual((work/'app.txt').read_text(),'preserved remote code')
   (work/'warnings.json').write_text('{"version":3}');return 0
  def before(attempt):
   if attempt==0:self.remote_change()
  self.assertEqual(publication.publish(self.repo,refresh,before),0)
  self.assertEqual(len(calls),1);self.assertEqual(self.read_remote('warnings.json'),'{"version":3}')
  self.assertEqual(self.read_remote('app.txt'),'preserved remote code')
  self.assertEqual((self.repo/'warnings.json').read_text(),'{"version":1}')
  self.assertEqual(len(self.git(self.repo,'worktree','list','--porcelain').split('worktree '))-1,1)
 def test_unchanged_source_publishes_candidate_without_repeat_download(self):
  (self.repo/'warnings.json').write_text('{"version":1}')
  def fail(work):raise AssertionError('No recapture needed')
  self.assertEqual(publication.publish(self.repo,fail),0)
  self.assertEqual(self.read_remote('warnings.json'),'{"version":1}')
 def test_disjoint_kvv_update_does_not_repeat_source_downloads(self):
  (self.repo/'warnings.json').write_text('{"version":1}')
  (self.other/'kvv-notices.json').write_text('{"items":[]}')
  self.git(self.other,'add','.');self.git(self.other,'commit','-m','independent KVV update');self.git(self.other,'push','origin','main')
  def fail(work):raise AssertionError('Disjoint update must reuse validated capture')
  self.assertEqual(publication.publish(self.repo,fail),0)
  self.assertEqual(self.read_remote('warnings.json'),'{"version":1}')
  self.assertEqual(self.read_remote('kvv-notices.json'),'{"items":[]}')
 def test_source_failure_stays_visible_and_unrelated_edits_are_rejected(self):
  self.remote_change()
  self.assertEqual(publication.publish(self.repo,lambda work:1),1)
  self.assertEqual(self.read_remote('warnings.json'),'{"version":2}')
  (self.repo/'app.txt').write_text('local edit')
  with self.assertRaisesRegex(RuntimeError,'unrelated'):publication.publish(self.repo)

if __name__=='__main__':unittest.main()
