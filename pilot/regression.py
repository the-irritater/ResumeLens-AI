from src import candidate as c, skill_matcher as old
from unittest.mock import patch
pos=[('Java','Java development'),('Excel','Advanced Excel'),('Python','Python scripts'),('SQL','SQL queries'),('Power BI','PowerBI dashboard'),('R','Used R.'),('C++','C++ developer'),('C#','Worked in C#.'),('Tableau','Tableau charts'),('Git','Git version control'),('React','React.js apps'),('Python','No prior jobs, built Python tools')]
neg=[('Java','JavaScript'),('Excel','Excellent communication'),('Python','No experience with Python'),('SQL','Python only'),('SQL','NoSQL'),('R','Research'),('C','C++'),('Java','Never used Java'),('React','Reactive design'),('Go','Google'),('Tableau','Power BI charts'),('Git','SQL and Excel')]
def check(label):
    for module in (old,c):
        errors=[]
        for k,t in pos+neg:
            result=module.match_keywords(dict(technical_skills=[k]),t,use_semantic=False)
            if bool(result['matched'])!=((k,t) in pos): errors.append((k,t))
        print(label,module.__name__,len(pos+neg)-len(errors),errors)
check('first')
pos=[('SQL','MS SQL Server'),('Python','Python-based analytics'),('Power BI','Power-BI'),('Java','Java/Spring'),('Excel','MS Excel'),('C++','C++17'),('Git','Tools: Git, Docker'),('R','R programming'),('JavaScript','JavaScript ES6'),('Docker','Docker containers')]
neg=[('Python','Planning to learn Python'),('SQL','Not familiar with SQL'),('Java','JavaScript ES6'),('R','R&D team'),('Excel','Excellence award'),('Git','GitHub'),('Docker','No Docker skills'),('C#','Java only'),('C','C#'),('SQL','SQL is not a skill I have')]
check('next')
with patch.object(c,'_semantic_match',return_value=[dict(keyword='analytics',matched_to='analysis',similarity=.9)]):
    assert c.match_keywords(dict(technical_skills=['analytics']),'analysis',use_semantic=True)['overall_match_rate']==.5
for k,t in [('Java','JavaScript'),('Excel','Excellent communication'),('Python','No experience with Python')]:
    assert c.match_keywords(dict(technical_skills=[k]),t,use_semantic=False)['overall_match_rate']==0
