let source=snapshot
function renderCode(){
  const code=$('#code')
  code.replaceChildren()
  source.split(/\r?\n/).forEach((line,i)=>{
    const number=document.createElement('span')
    number.textContent=i+1
    code.append(number)
    const tokens=line.split(/(\b(?:mov|jmp|int|call|ret|cmp|add|sub|mul|div|push|pop|xor|db|dw|equ|jne|je|jb|ja)\b)/ig)
    tokens.forEach((token,j)=>{
      if(j%2){
        const mark=document.createElement('b')
        mark.textContent=token
        code.append(mark)
      }else code.append(token)
    })
    code.append('\n')
  })
}
if(location.protocol!=='file:') fetch('coursework/Project.asm').then(async response=>{
  if(response.ok){source=await response.text();renderCode()}
}).catch(()=>{})
$('#view').onclick=()=>{renderCode();$('dialog').showModal();$('#code').scrollTop=0}
$('#close').onclick=()=>$('dialog').close()
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(source);$('#copy').textContent='Copied'}
  catch{window.getSelection().selectAllChildren($('#code'));$('#copy').textContent='Press Ctrl+C'}
  setTimeout(()=>$('#copy').textContent='Copy',2000)
}

