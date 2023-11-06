import style from "@styles/features/system/settings-help-instructions.module.scss"
import { Pagination, Spin } from "antd"
import { FC, useCallback, useState } from "react"
import Pdf from "@assets/imgs/system/test.pdf"
import { Document, Page, pdfjs } from "react-pdf"
import csn from "classnames"

// never use CDN resources in project!!!
import * as pdfJS from "pdfjs-dist"
import pdfJSWorkerURL from "pdfjs-dist/build/pdf.worker?url"
pdfJS.GlobalWorkerOptions.workerSrc = pdfJSWorkerURL

export const HelpInstructions: FC<{}> = () => {
  const [totalPages, setTotalPage] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)

  const onDocumentLoadSuccess = useCallback(
    ({ numPages }: any) => {
      setTotalPage(numPages)
    },
    [setTotalPage],
  )

  return (
    <div className={csn(style.main, "flex column")}>
      <Document
        className={csn(style.box, "flex a-center j-center wrap")}
        file={Pdf}
        loading={
          <div className={csn(style.lading, "flex a-center j-center")}>
            <Spin size="large" tip="数据加载中..." />
          </div>
        }
        onLoadSuccess={onDocumentLoadSuccess}
      >
        {Array(2)
          .fill(0)
          .map((ele, i) => {
            return (
              <Page
                className={style.page}
                key={i + 1}
                pageNumber={currentPage + i + 1}
                width={600}
                loading={
                  <div className={csn(style.lading, "flex a-center j-center")}>
                    <Spin size="large" />
                  </div>
                }
              />
            )
          })}
      </Document>
      <Pagination
        className={style.pagination}
        current={currentPage}
        pageSize={2}
        total={totalPages}
        showTotal={(total) => `共  ${total} 项数据`}
        onChange={(e) => setCurrentPage(e)}
      />
    </div>
  )
}
