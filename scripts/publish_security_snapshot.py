"""Publish public snapshots without rebasing competing generated JSON commits.

Only temporary, owned worktrees are changed. Changed security inputs require
fresh validation and capture; independent KVV/documentation changes may reuse
the checked capture. Never merge competing snapshot JSON using ours/theirs.
"""
import os, pathlib, subprocess, tempfile

FILES = ('kvv-departures.json','utility-publications.json','warnings.json','germany.json','global-disasters.json','travel-updates.json',
         'cert-bund.json','pegel-maxau.json','source-status.json','cyber-warnings.json','demonstrations.json','nina-national.json')
NODE_TESTS = ('test-kvv-departures-ui.cjs','test_kvv_resume.cjs','test-utility-ui.cjs','check-js.cjs','test-sw.cjs','test-kvv-sw.cjs','test-monitor-status.cjs',
              'test-additional-sources-ui.cjs','test-push.cjs','test-kvv-events.cjs','test-kvv-subscriptions.cjs',
              'test-location.cjs','test-nina-ui.cjs','test-construction.cjs',
              'test-construction-ui.cjs','test-kvv-ui.cjs','test-route-archive.cjs',
              'test-route-archive-ui.cjs','test-traffic-alerts-ui.cjs')
DISJOINT_DATA = {'public-reports.json','kvv-notices.json','kvv-source-status.json'}

def run(args, cwd, check=True):
    result = subprocess.run(args, cwd=cwd, text=True, capture_output=True)
    if check and result.returncode:
        raise RuntimeError('Publication command failed: ' + args[0] + ' ' + args[1])
    return result

def validate_refresh(root):
    run(['python3','-m','unittest','discover','-s','tests','-v'], root)
    for name in NODE_TESTS:
        run(['node','tests/'+name], root)
    result = run(['python3','scripts/refresh_public_data.py'], root, check=False)
    if result.returncode:
        print('Fresh source recapture incomplete; successful sources may be published, failed data stays retained')
        print(result.stdout[-3000:])
        print(result.stderr[-1000:])
    return result.returncode

def publish(root, refresh=validate_refresh, before_push=None, attempts=3):
    root = pathlib.Path(root).resolve()
    base = run(['git','rev-parse','HEAD'], root).stdout.strip()
    changed = run(['git','diff','--name-only','HEAD'], root).stdout.splitlines()
    if any(name not in FILES for name in changed):
        raise RuntimeError('Refusing to publish with unrelated tracked changes')
    candidate = {name:(root/name).read_bytes() for name in FILES if (root/name).is_file()}
    captured_head = base
    source_failed = False
    for attempt in range(attempts):
        run(['git','fetch','origin','main'], root)
        head = run(['git','rev-parse','origin/main'], root).stdout.strip()
        with tempfile.TemporaryDirectory(prefix='ka-publication-') as parent:
            work = pathlib.Path(parent)/'snapshot'
            run(['git','worktree','add','--detach',str(work),head], root)
            try:
                moved = run(['git','diff','--name-only',captured_head,head], root).stdout.splitlines()
                reusable = all(name in DISJOINT_DATA or name.startswith('docs/') for name in moved)
                if reusable:
                    # A separate KVV/police/documentation commit changes neither
                    # security code nor these snapshots. Reuse the already
                    # validated capture; avoid a redundant burst at providers.
                    for name, content in candidate.items():
                        (work/name).write_bytes(content)
                else:
                    # Preserve all current remote code and editorial changes;
                    # regenerate data instead of replaying an older snapshot.
                    source_failed = bool(refresh(work))
                    candidate = {name:(work/name).read_bytes() for name in FILES if (work/name).is_file()}
                captured_head = head
                names = [name for name in FILES if (work/name).is_file()]
                if not names:
                    raise RuntimeError('No public snapshots available')
                run(['git','add','--',*names], work)
                if run(['git','diff','--cached','--quiet'], work, check=False).returncode == 0:
                    return 1 if source_failed else 0
                run(['git','-c','user.name=github-actions[bot]',
                     '-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
                     'commit','-m','Refresh verified public snapshots'], work)
                if before_push:
                    before_push(attempt)
                pushed = run(['git','push','origin','HEAD:main'], work, check=False)
                if pushed.returncode == 0:
                    print('Published snapshots from current remote source; attempt', attempt+1)
                    return 1 if source_failed else 0
                print('Publication rejected; revalidate and recapture on latest source before retry')
            finally:
                run(['git','worktree','remove','--force',str(work)], root)
    raise RuntimeError('Publication failed after bounded fresh-source attempts; no force push used')

if __name__ == '__main__':
    if os.environ.get('GITHUB_ACTIONS') != 'true':
        raise SystemExit('CLI publication is restricted to the existing GitHub Actions runner')
    raise SystemExit(publish(pathlib.Path.cwd()))

