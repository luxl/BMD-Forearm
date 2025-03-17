import PdfSrc from "@assets/imgs/system/bmd.pdf"
import style from "@styles/features/system/settings-help-instructions.module.scss"
import { Button, Pagination, Slider, Spin } from "antd"
import csn from "classnames"
import * as pdfJS from "pdfjs-dist"
import pdfJSWorkerURL from "pdfjs-dist/build/pdf.worker?url"
import { FC, useCallback, useEffect, useState } from "react"
import { Document, Outline, Page } from "react-pdf"
import "react-pdf/dist/esm/Page/AnnotationLayer.css"
import "react-pdf/dist/esm/Page/TextLayer.css"
pdfJS.GlobalWorkerOptions.workerSrc = pdfJSWorkerURL

export const HelpInstructions: FC<{ refresh?: number }> = ({ refresh }) => {
  const [totalPages, setTotalPage] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [render, setRender] = useState(true)
  const [scale, setScale] = useState(1)

  const onDocumentLoadSuccess = useCallback(
    ({ numPages }: any) => {
      setTotalPage(numPages)
      setTimeout(() => setRender(true), 1000)
    },
    [setTotalPage],
  )

  useEffect(() => {
    setScale(1)
    setCurrentPage(1)
  }, [refresh])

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
        {/* {Array(2)
          .fill(0)
          .map((ele, i) => {
            const page = currentPage * 2 + i - 1
            if (page > totalPages || page < 1)
              return <div style={{ flex: 1, border: "none" }} key={i + 1}></div>
            return ( */}
        <div className={style.sliderBoxPar}>
          <div className={csn(style.sliderBox, "flex a-center")}>
            <div className={style.title}>比例</div>
            <div className={style.desc}>{(scale * 100).toFixed(0)}%</div>
            <Slider
              className={style.slider}
              value={scale}
              max={2}
              min={1}
              step={0.1}
              tooltip={{ formatter: null }}
              onChange={(e) => {
                setScale(e)
              }}
            />
            <Button
              className={style.btn}
              type="primary"
              onClick={() => {
                setScale(1)
              }}
            >
              重置
            </Button>
          </div>
          <Page
            className={csn(style.page)}
            key={currentPage}
            pageNumber={currentPage}
            width={600}
            scale={scale}
            loading={
              <div className={csn(style.lading, "flex a-center j-center")}>
                <Spin size="large" />
              </div>
            }
          />
        </div>
        {/* )
          })} */}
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
