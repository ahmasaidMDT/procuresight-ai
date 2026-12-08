// Minimal, dependency-free XLSX workbook for one report sheet.
// ZIP uses stored entries; all text cells are inline strings (never formulas).
const utf8 = new TextEncoder()
const xml = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').slice(0,32767).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0})
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function block(size){const bytes=new Uint8Array(size);return {bytes,v:new DataView(bytes.buffer)}}
function zip(entries){
  const parts=[],central=[]
  let offset=0,centralSize=0
  for(const [name,text] of entries){
    const filename=utf8.encode(name),data=utf8.encode(text),crc=crc32(data)
    const a=block(30), b=block(46)
    const u16=(v,i,n)=>v.setUint16(i,n,true),u32=(v,i,n)=>v.setUint32(i,n,true)
    u32(a.v,0,0x04034b50);u16(a.v,4,20);u16(a.v,6,0x800);u16(a.v,12,33);u32(a.v,14,crc);u32(a.v,18,data.length);u32(a.v,22,data.length);u16(a.v,26,filename.length)
    u32(b.v,0,0x02014b50);u16(b.v,4,20);u16(b.v,6,20);u16(b.v,8,0x800);u16(b.v,14,33);u32(b.v,16,crc);u32(b.v,20,data.length);u32(b.v,24,data.length);u16(b.v,28,filename.length);u32(b.v,42,offset)
    parts.push(a.bytes,filename,data);central.push(b.bytes,filename)
    offset+=a.bytes.length+filename.length+data.length;centralSize+=b.bytes.length+filename.length
  }
  const end=block(22);end.v.setUint32(0,0x06054b50,true);end.v.setUint16(8,entries.length,true);end.v.setUint16(10,entries.length,true);end.v.setUint32(12,centralSize,true);end.v.setUint32(16,offset,true)
  const result=new Uint8Array(offset+centralSize+22);let pos=0
  for(const p of [...parts,...central,end.bytes]){result.set(p,pos);pos+=p.length}
  return result
}
function col(i){let s='';for(let n=i+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
export function buildWorkbook(rows){
  if(!rows.length||rows.length>501||rows.some(r=>r.length>40))throw Error('Report exceeds supported worksheet size.')
  const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg='http://schemas.openxmlformats.org/package/2006/relationships'
  const content='http://schemas.openxmlformats.org/package/2006/content-types'
  const sheetRows=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((value,j)=>{
    const ref=col(j)+(i+1)
    return typeof value==='number'&&Number.isFinite(value)?'<c r="'+ref+'"><v>'+value+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value??'')+'</t></is></c>'
  }).join('')+'</row>').join('')
  const last=col(Math.max(1,rows[0].length)-1)+rows.length
  return zip([
    ['[Content_Types].xml',header+'<Types xmlns="'+content+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels',header+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml',header+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Screening Results" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels',header+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml',header+'<worksheet xmlns="'+ns+'"><dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>'+sheetRows+'</sheetData><autoFilter ref="A1:'+last+'"/></worksheet>']
  ])
}
export function downloadWorkbook(filename,rows){
  const bytes=buildWorkbook(rows)
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
