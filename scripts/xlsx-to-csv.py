import zipfile,re,html,sys,csv
z=zipfile.ZipFile(sys.argv[1])
print([n for n in z.namelist() if 'sheet' in n or 'workbook.xml' in n], file=sys.stderr)
ss=[]
if 'xl/sharedStrings.xml' in z.namelist():
    x=z.read('xl/sharedStrings.xml').decode('utf8')
    for si in re.findall(r'<si>(.*?)</si>',x,flags=re.S):
        ss.append(html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>',si,flags=re.S))))
x=z.read(sys.argv[2]).decode('utf8')
w=csv.writer(open(sys.argv[3],'w',newline=''))
def col(ref):
    n=0
    for ch in re.match(r'[A-Z]+',ref).group(): n=n*26+ord(ch)-64
    return n-1
for row in re.findall(r'<row[^>]*>(.*?)</row>',x,flags=re.S):
    out=[]
    for m in re.finditer(r'<c r="([A-Z]+\d+)"([^>]*?)(?:/>|>(.*?)</c>)',row,flags=re.S):
        ref,attr,body=m.groups(); i=col(ref)
        while len(out)<=i: out.append('')
        if body is None: continue
        v=re.search(r'<v>(.*?)</v>',body,flags=re.S)
        if 't="s"' in attr and v: out[i]=ss[int(v.group(1))]
        elif 'inlineStr' in attr: out[i]=html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>',body,flags=re.S)))
        elif v: out[i]=html.unescape(v.group(1))
    w.writerow(out)
