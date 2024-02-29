import style from "@styles/features/system/settings-help-instructions.module.scss"
import { Pagination, Spin } from "antd"
import { FC, useCallback, useEffect, useState } from "react"
import PdfSrc from "@assets/imgs/system/bmd.pdf"
import { Document, Outline, Page, Thumbnail, pdfjs } from "react-pdf"
import csn from "classnames"
import "react-pdf/dist/esm/Page/AnnotationLayer.css"
import "react-pdf/dist/esm/Page/TextLayer.css"
import * as pdfJS from "pdfjs-dist"
import pdfJSWorkerURL from "pdfjs-dist/build/pdf.worker?url"
pdfJS.GlobalWorkerOptions.workerSrc = pdfJSWorkerURL

export const HelpInstructions: FC<{}> = () => {
  const [totalPages, setTotalPage] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [render, setRender] = useState(true)

  const onDocumentLoadSuccess = useCallback(
    ({ numPages }: any) => {
      setTotalPage(numPages)
      setTimeout(() => setRender(true), 1000)
    },
    [setTotalPage],
  )

  return (
    <div className={csn(style.main, "flex column")}>
      <Document
        className={csn(
          "custom-classname-document flex a-center j-center",
          style.box,
        )}
        file={PdfSrc}
        loading={
          <div
            className={csn(style.lading, "flex a-center j-center")}
            style={{ height: "100%" }}
          >
            <Spin size="large" />
          </div>
        }
        onLoadSuccess={onDocumentLoadSuccess}
      >
        {render ? (
          <Outline
            className={csn(style.outline, "custom-classname-outline")}
            onItemClick={({ dest, pageIndex, pageNumber }) => {
              setCurrentPage(Math.ceil(pageNumber / 2))
            }}
          />
        ) : null}
        {Array(2)
          .fill(0)
          .map((ele, i) => {
            const page = currentPage * 2 + i - 1
            if (page > totalPages || page < 1)
              return <div style={{ flex: 1, border: "none" }} key={i + 1}></div>
            return (
              <Page
                className={csn(style.page)}
                key={i + 1}
                pageNumber={page}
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
        onChange={(e) => {
          setCurrentPage(e)
        }}
      />
    </div>
  )
}
