'use client'
export default function ErrorView({reset}){return <section role="alert"><h1>기록을 불러오지 못했어요</h1><button onClick={reset}>다시 시도</button> <a href="/">처음으로</a></section>}