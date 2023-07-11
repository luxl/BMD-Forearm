import React, { useRef } from "react";
import { icon } from ".";
import { ProComponent } from "./ProComponent";
import { css } from "@emotion/css";
import { number$, S$, schema$ } from "@chongming/schemable";
import { Natural } from "@chongming/fp";

export const StateSchema = S$.struct({
  total: S$.natural,
  offset: S$.natural,
  pageSize: S$.natural,
});
export type State = schema$.TypeOf<typeof StateSchema>;

export const Component: ProComponent<State, Natural> = ({
  state: { total, offset, pageSize },
  onEvent,
}) => {
  const totalIndex = number$.ceil(total / pageSize);
  const currentIndex = number$.ceil(offset / pageSize);
  let minIndex = offset - 4 > 1 ? offset - 4 : 1;
  const maxIndex = minIndex + 8 < totalIndex ? minIndex + 8 : totalIndex;
  if (maxIndex === totalIndex) {
    minIndex = Math.max(maxIndex - 8, 1);
  }
  const pageArr = [];
  for (let index = minIndex; index <= maxIndex; index++) {
    pageArr.push(index);
  }
  const pageRectArr = pageArr.map((x) => {
    return (
      <div
        key={"page-" + x}
        // className={cx("page-single-area", currentIndex === x ? "current" : "")}
        onClick={() => onEvent(x as Natural)}
      >
        {x}
      </div>
    );
  });
  const jumpToRef = useRef<HTMLInputElement | null>(null);
  const validPageNumber = () => {
    console.log(maxIndex, totalIndex);
    if (jumpToRef.current && Number(jumpToRef.current.value)) {
      const newPage = Math.max(
        1,
        Math.min(totalIndex, Math.round(Number(jumpToRef.current.value)))
      );

      onEvent(newPage as Natural);
    }
  };

  return (
    <div
      className={css`
        display: flex;
      `}
    >
      <button onClick={() => onEvent(1 as Natural)}>
        <i>
          <icon.BarLeftTriangle width="1em" height="1em" />
        </i>
      </button>
      <div
        className="page-single-area iconfont pi-previous-index"
        onClick={() => onEvent(Math.max(currentIndex - 1, 1) as Natural)}
      ></div>
      {pageRectArr}
      <div
        className="page-single-area iconfont pi-next-index"
        onClick={() =>
          onEvent(Math.min(currentIndex + 1, totalIndex) as Natural)
        }
      ></div>
      <div
        className="page-single-area iconfont pi-max-index"
        onClick={() => onEvent(totalIndex as Natural)}
      ></div>
      <div>共{totalIndex}页</div>
      <div>
        跳至
        <input
          type="number"
          className="page-single-area jump-page"
          ref={jumpToRef}
          onBlur={() => {
            validPageNumber();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              validPageNumber();
            }
          }}
        />
        页
      </div>
    </div>
  );
};
