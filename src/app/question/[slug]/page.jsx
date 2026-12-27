import {questions,question,meta,story} from '../../../lib/catalog'
import {Stats,Directory} from '../../Records'
export const dynamicParams=false
export function generateStaticParams(){return questions.map(({slug})=>({slug}))}
export async function generateMetadata({params}){
 const q=question((await params).slug)
 return meta('/question/'+q.slug,q.text,story(q))
}
export default async function Page({params}){
 const q=question((await params).slug)
 return <><h1>{q.text}</h1><Stats q={q}/><Directory/></>
}
