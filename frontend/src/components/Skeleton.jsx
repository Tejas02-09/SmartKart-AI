import React from 'react'

export default function Skeleton({rows=8, cols=4}){
  return (
    <div className="grid" style={{gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap: '1rem'}}>
      {Array.from({length: rows}).map((_,i)=> (
        <div key={i} className="animate-pulse bg-white dark:bg-slate-800 p-4 rounded shadow-sm">
          <div className="bg-gray-200 dark:bg-slate-700 h-40 mb-2 rounded" />
          <div className="h-4 bg-gray-200 dark:bg-slate-700 mb-2 w-3/4 rounded" />
          <div className="h-4 bg-gray-200 dark:bg-slate-700 w-1/2 rounded" />
        </div>
      ))}
    </div>
  )
}
