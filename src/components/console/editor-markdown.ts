import { Node } from '@tiptap/react'

// Keep vault references and TeX intact when the surrounding paragraphs are edited.
export const Literal = Node.create({
  name:'prismLiteral',
  group:'inline',
  inline:true,
  atom:true,
  addAttributes:()=>({raw:{default:''}}),
  renderHTML:({node})=>['span',{'data-literal':node.attrs.raw},node.attrs.raw],
  parseHTML:()=>[{tag:'span[data-literal]',getAttrs:el=>({raw:el.getAttribute('data-literal')})}],
  renderText:({node})=>node.attrs.raw,
  markdownTokenizer:{
    name:'prismLiteral',
    level:'inline',
    start:src=>src.search(/!?\[\[|\$/),
    tokenize(src){
      const raw=src.match(/^(?:!?\[\[[^\]\n]+\]\]|\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\n])+?\$)/)?.[0]
      if(raw)return {type:'prismLiteral',raw}
    },
  },
  parseMarkdown:token=>({type:'prismLiteral',attrs:{raw:token.raw}}),
  renderMarkdown:node=>node.attrs?.raw||'',
})

export function restoreTypedLinks(text:string){
  return text.replace(/\\\[\\\[([^\n\]]+)\\\]\\\]/g,'[[$1]]')
}
