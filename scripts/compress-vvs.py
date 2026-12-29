"""Lossless deterministic transport copy; never change source or retrieval clocks."""
import gzip, json, pathlib
def compress(source=pathlib.Path('stuttgart-netz.json'), target=pathlib.Path('stuttgart-netz.json.gz')):
    raw=source.read_bytes()
    if not raw or len(raw)>30_000_000: raise ValueError('snapshot size')
    data=json.loads(raw)
    if data.get('source')!='VVS' or not data.get('retrieved_at') or not data.get('checked_service_date'): raise ValueError('snapshot metadata')
    packed=gzip.compress(raw,compresslevel=9,mtime=0)
    if gzip.decompress(packed)!=raw: raise ValueError('transport roundtrip')
    if not target.exists() or target.read_bytes()!=packed:
        tmp=target.with_suffix('.tmp');tmp.write_bytes(packed);tmp.replace(target)
    print(f'VVS transport {len(raw)} -> {len(packed)} bytes; clocks unchanged')
if __name__=='__main__': compress()
