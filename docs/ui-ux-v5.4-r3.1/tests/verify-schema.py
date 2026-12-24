from pathlib import Path
import json,jsonschema,copy
p=Path(__file__).parent
schema=json.loads((p.parent/'Goal.schema.json').read_text())
v=jsonschema.Draft202012Validator(schema);v.check_schema(schema)
for fixture in ['goal-fixture.json','draft-fixture.json']:
 v.validate(json.loads((p/fixture).read_text()))
g=json.loads((p/'goal-fixture.json').read_text())
for k,val in [('goal',''),('acceptance',[]),('missing',['missing'])]:
 b=copy.deepcopy(g);b[k]=val;assert not v.is_valid(b)
b=copy.deepcopy(g);b['authorization']['allowed']=['write'];assert not v.is_valid(b)
print('PASS 2 positive (draft/ready), 4 negative (empty target/AC, missing, write grant)')
