"""Merge current release retest runs in execution order, keeping every attempt."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--run',type=Path,action='append',required=True)
parser.add_argument('--output',type=Path,default=ROOT/'.qa.local/retest-2026-12-25/consolidated')
args=parser.parse_args()
runs=[]
for path in args.run:
    directory=path.resolve()
    metadata=json.loads((directory/'metadata.json').read_text(encoding='utf-8'))
    records=json.loads((directory/'results.json').read_text(encoding='utf-8'))
    runs.append((directory,metadata,records))
runs.sort(key=lambda run:run[1]['startedAt'])
assert len({m['frontend']['commit'] for _,m,_ in runs})==1,'Frontend release changed: use separate report scopes.'
assert len({m['backendSource']['commit'] for _,m,_ in runs})==1,'Backend source revision changed: use separate report scopes.'
combined={}
history=[]
sources=[]
for directory,metadata,records in runs:
    for cid,result in records.items():
        updated={**result,'runId':metadata['runId'],'sourceLedger':str(directory.relative_to(ROOT)/'results.json')}
        combined[cid]=updated
        history.append(updated)
    sources.append({'runId':metadata['runId'],'directory':str(directory.relative_to(ROOT)),'startedAt':metadata['startedAt'],'finishedAt':metadata.get('finishedAt'),'caseRecords':len(records),'ledgerSha256':hashlib.sha256((directory/'results.json').read_bytes()).hexdigest()})
metadata={
    'runId':'retest-296-2026-12-25','startedAt':runs[0][1]['startedAt'],
    'frontend':runs[-1][1]['frontend'],'backendSource':runs[-1][1]['backendSource'],
    'note':'Consolidated snapshot of listed current retest runs on the same application source revisions. Uses the latest recorded outcome per case, not the best outcome. Every previous attempt is retained. Test harness fixes and newly prepared prerequisites are reflected in the later runs; no 13-Dec historical Pass is carried into this retest.',
    'sourceRuns':sources,'generatedAt':datetime.now(timezone.utc).isoformat(),
}
if all(s['finishedAt'] for s in sources):metadata['finishedAt']=max(s['finishedAt'] for s in sources)
output=args.output.resolve();output.mkdir(parents=True,exist_ok=True)
for name,value in [('metadata.json',metadata),('results.json',combined),('execution-history.json',history)]:
    (output/name).write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'caseRecords':len(combined),'attempts':len(history),'counts':dict(Counter(r['status'] for r in combined.values())),'sourceRuns':len(sources),'allRunsFinished':'finishedAt' in metadata},ensure_ascii=False))
