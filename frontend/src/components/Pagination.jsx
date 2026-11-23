import paginator from "osa-mix/pages"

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
