import React, { useState } from 'react'

/**
 * 
 * @param {{totalPages:Number, changePage:(page:Number)=> void}} param0 
 * @returns 
 */
function Pagination({ totalPages, changePage }) {
    let next_p = pages.active + 1
    let past_page = pages.active - 1

    function page_links(start, current, max) {
        let range = Array.from({ start: start, length: max })
        return (
            <>
                {range.map((item, i) => {
                    var page_num = i + 1
                    if (page_num == current) {
                        return <li>
                            <a href=""
                                className='active'
                                aria-disabled="true"
                                aria-current="page"
                                aria-label={"sivu " + { page_num }}>
                                {page_num}
                            </a></li>
                    }
                    else {
                        console.log("link gen", item, i)
                        return <><li><a href={"#"} onClick={(e) => { e.preventDefault(); changePage(page_num) }} aria-label={"sivu " + { page_num }}> {page_num}</a></li></>
                    }
                })}
            </>
        )
    }
    var last_page = next_p == pages.pages
    return (<>

        <ul className='pagination' aria-label='Pagination'>
            <li><a href={"#"} onClick={(e) => { e.preventDefault(); pages.func(past_page) }}>&laquo;</a></li>
            {page_links(1, pages.active, pages.pages)}
            {<li>
                <a className={last_page ? "disabled" : ""}
                    href={"#"} onClick={(e) => { e.preventDefault(); pages.func(next_p) }} aria-disabled={last_page ? "true" : "false"}>&raquo;</a></li>}

        </ul ></>)

}