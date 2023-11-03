import { operatorApiClient } from "@api/operator-api"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/features/system/settings-help-instructions.module.scss"
import { Button, Form, Input, Pagination, Spin, message } from "antd"
import { FormInstance } from "antd/lib/form/Form"
import { useAtom } from "jotai"
import { FC, useRef, useState } from "react"
import * as uuid from "uuid"
import Pdf from "@assets/imgs/system/test.pdf"
import { Document, Page, pdfjs } from "react-pdf"
import csn from "classnames"

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`

export const HelpInstructions: FC<{}> = () => {
  const [totalPages, setTotalPage] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)

  const onDocumentLoadSuccess = ({ numPages }: any) => {
    setTotalPage(numPages)
  }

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
        {Array(2 || [])
          .fill(0)
          .map((ele, i) => {
            return (
              <Page
                className={style.page}
                key={i + 1}
                pageNumber={currentPage + i + 1}
                width={580}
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
