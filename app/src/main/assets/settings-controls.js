/* Keep form values and change handlers on their original controls. */
'use strict';
const choiceDialog=document.querySelector('#settingsChoice');
let choiceTrigger=null;
const choiceButtons=new Map();
function closeChoice(){
  if(!choiceDialog.open)return false;
  choiceDialog.close();
  return true;
}
choiceDialog.querySelector('.sheet-handle').onclick=closeChoice;
choiceDialog.addEventListener('click',e=>{if(e.target===choiceDialog&&e.clientY<choiceDialog.getBoundingClientRect().top)closeChoice();});
choiceDialog.addEventListener('close',()=>{
  if(choiceDialog.open)return;
  if(choiceTrigger?.isConnected&&sheet.open)choiceTrigger.focus({preventScroll:true});
  choiceTrigger=null;
  $('#choiceBody').replaceChildren();
});
function syncSheetChoices(){
  for(const [field,button] of choiceButtons){
    if(!field.isConnected){choiceButtons.delete(field);continue;}
    const value=field.tagName==='SELECT'?field.selectedOptions[0]?.textContent:field.value;
    const text=value||'请选择';
    if(button.textContent!==text)button.textContent=text;
    button.disabled=field.disabled;
    button.setAttribute('aria-label',button.dataset.label+'，'+text);
  }
}
let choiceSerial=0;
function prepareSheetChoices(root=$('#sheetBody')){
  syncSheetChoices();
  const fields=root.querySelectorAll('select.form-select,input[type=time]');
  fields.forEach(field=>{
    const existing=field.nextElementSibling;
    if(existing?.classList.contains('journal-choice')){choiceButtons.set(field,existing);return;}
    const label=field.closest('label');
    const title=label?.querySelector('.form-label')?.textContent || field.getAttribute('aria-label') || '请选择';
    const button=document.createElement('button');
    button.type='button';button.className='form-select journal-choice';button.id='sheet-choice-'+(++choiceSerial);
    button.dataset.label=title;button.setAttribute('aria-haspopup','dialog');
    if(label)label.htmlFor=button.id;
    field.classList.add('choice-source');
    field.after(button);choiceButtons.set(field,button);
    button.onclick=()=>openSheetChoice(field,button);
  });
  syncSheetChoices();
}
function openSheetChoice(control,button){
  if(control.disabled)return;
  choiceTrigger=button;
  $('#choiceTitle').textContent=button.dataset.label;
  const body=$('#choiceBody');
  body.replaceChildren();
  function commit(value){
    if(!control.isConnected || control.disabled){closeChoice();return;}
    control.value=value;
    control.dispatchEvent(new Event('input',{bubbles:true}));
    control.dispatchEvent(new Event('change',{bubbles:true}));
    syncSheetChoices();closeChoice();
  }
  if(control.tagName==='SELECT'){
    const list=document.createElement('div');
    list.className='choice-options';
    for(const option of control.options){
      const item=document.createElement('button');
      item.type='button';item.className='choice-option';item.textContent=option.textContent;
      item.disabled=option.disabled;item.setAttribute('aria-pressed',String(option.selected));
      item.onclick=()=>commit(option.value);list.append(item);
    }
    body.append(list);
  }else{
    const [hour,minute]=(control.value||'00:00').split(':');
    const form=document.createElement('form');form.className='time-choice';
    form.innerHTML=group(
      field('小时',input('hour',hour,'text','inputmode="numeric" maxlength="2" pattern="([01]?[0-9]|2[0-3])" enterkeyhint="next" required')),
      field('分钟',input('minute',minute,'text','inputmode="numeric" maxlength="2" pattern="[0-5]?[0-9]" enterkeyhint="done" required'))
    )+'<p class="time-error" role="alert" hidden></p><footer>'+
      (!control.required&&control.value?'<button type="button" class="secondary">清除时间</button>':'')+saveButton('确定')+'</footer>';
    const clear=form.querySelector('.secondary');
    if(clear)clear.onclick=()=>commit('');
    const error=form.querySelector('.time-error');
    form.addEventListener('invalid',event=>{
      event.preventDefault();
      const invalid=form.querySelector('input:invalid');
      error.textContent=invalid===form.elements.hour?'小时请填 0 到 23':'分钟请填 0 到 59';
      error.hidden=false;
      invalid.focus();
    },true);
    form.oninput=()=>{error.hidden=true;};
    form.onfocusin=event=>{if(event.target.tagName==='INPUT')event.target.select();};
    form.elements.hour.onkeydown=event=>{
      if(event.key==='Enter'&&!event.isComposing){
        event.preventDefault();
        if(form.elements.hour.reportValidity())form.elements.minute.focus();
      }
    };
    form.onsubmit=e=>{e.preventDefault();commit(form.elements.hour.value.padStart(2,'0')+':'+form.elements.minute.value.padStart(2,'0'));};
    body.append(form);
  }
  choiceDialog.showModal();
  const selected=body.querySelector('[aria-pressed=true]');
  if(selected){selected.focus({preventScroll:true});selected.scrollIntoView({block:'nearest'});}
}
$('#sheetBody').addEventListener('change',syncSheetChoices);
