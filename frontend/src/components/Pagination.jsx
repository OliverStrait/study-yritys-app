function paginator(current, max, limit_low = 5, limit_max = 5) {
    const start_page = Math.max(1, current - limit_low)

    const end_page = (Math.min(max, current + limit_max)
        + Math.max(limit_max + 1 - current, 0)
    )

    const pages = Array.from({ length: end_page > max ? max : end_page - start_page + 1 }, (_, i) => i + start_page)
    return {
        pages,
        skip: { end: end_page < max, start: start_page > 1 },
        disable: { start: current == 1, end: current == max },
        meta: { current: current, next: current + 1, before: current - 1, max }
    }
}

function Pagination({ current, pages, callback }) {

    const { pages: render_pages, skip: skip_to, disable, meta } = paginator(current, pages)

    return (
        <ul className='pagination' aria-label='Pagination'>
            {skip_to.start ? <li>
                <a href={"#"} onClick={(e) => { e.preventDefault(); callback(1) }}>&laquo;</a>
            </li> : ""
            }
            <li>
                <a className={disable.start ? "disabled" : ""} aria_label="Alkuun" href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.before) }}>&lt;</a>
            </li>
            {render_pages.map((page) => {
                if (page == current) {
                    return <li key={page}>
                        <a href=""
                            className='active'
                            aria-disabled="true"
                            aria-current="page"
                            aria-label={"sivu " + { page_num: page }}>
                            {page}
                        </a></li>
                }
                else {
                    return (
                        <li key={page}>
                            <a href={"#"} onClick={(e) => { e.preventDefault(); callback(page) }} aria-label={"sivu " + { page_num: page }}> {page}</a>
                        </li>
                    )
                }
            })}
            <li>
                <a className={disable.end ? "disabled" : ""}
                    href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.next) }} aria-disabled={disable.end ? "true" : "false"}>&gt;</a>
            </li>
            {skip_to.end ? <li>
                <a href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.max) }} >&raquo;</a>
            </li> : ""}
        </ul>
    )
}

export default Pagination
