import { Plugin } from '@tiptap/pm/state'
import { WikiLiteral } from './wiki-link'
import { Node, ReactNodeViewRenderer } from '@tiptap/react'

// Keep vault references and TeX intact when the surrounding paragraphs are edited.
export const Literal = Node.create({
  name:'prismLiteral',
  group:'inline',
  inline:true,
  atom:true,
  addNodeView:()=>ReactNodeViewRenderer(WikiLiteral,{as:'span'}),
  addProseMirrorPlugins(){
    const type=this.type
    return [new Plugin({
      appendTransaction(transactions,_,state){
        if(!transactions.some(t=>t.docChanged))return
        const tr=state.tr
        state.doc.descendants((node,pos,parent)=>{
          if(!node.isText || parent?.type.spec.code || !node.text?.includes(']]') ||
            node.marks.some(mark=>mark.type.spec.code || mark.type.name==='link'))return
          for(const match of node.text.matchAll(/(?<![\\!])\[\[[^\[\]\n]+\]\]/g)){
            const from=tr.mapping.map(pos+match.index)
            tr.replaceWith(from,from+match[0].length,type.create({raw:match[0]},null,node.marks))
          }
        })
        return tr.docChanged?tr:undefined
      },
    })]
  },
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
