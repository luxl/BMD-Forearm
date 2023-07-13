import { DownOutlined, UpOutlined } from "@ant-design/icons";
import { filter as doFilter, F as f$ } from "@api/db-filter";
import { studyApiClient } from "@api/study-api";
import {
  CurrentScanIdAtom,
  ImageDataAtom,
  ProtocolDetailsAtom,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom";
import { tileAffineByScanLength } from "@features/image/utils";
import { Viewer } from "@features/image/viewer";
import { A, ADR, F, O, pipe } from "@mobily/ts-belt";
import {
  StudyItem,
  StudyProtocolItem,
  studyItemSchema,
} from "@schema/study/study-item-schema";
import style from "@styles/features/inspect/follow-up-image.module.scss";
import { Button, Empty, Table, Tooltip, message } from "antd";
import { ColumnsType } from "antd/es/table";
import csn from "classnames";
import { mat4 } from "gl-matrix";
import { useAtom, useAtomValue } from "jotai";
import { DateTime } from "luxon";
import { FC, useEffect, useState, useMemo } from "react";
import { P, match } from "ts-pattern";

type DataType = { key: string } & StudyItem;
type ScanQueueItem = {
  scanId: string;
  type: string;
};

export const FollowUpImage: FC<{ patientId: string; studyId: string }> = ({
  patientId,
  studyId,
}) => {
  const [protocolDetails, setProtocolDetails] = useAtom(ProtocolDetailsAtom);
  const [selectedScanId, setSelectedScanId] = useAtom(SelectedScanIdAtom);
  const [showStudyListStatus, setStudyListStatus] = useState(false);
  const [studyList, setStudyList] = useState<DataType[]>([]);
  const [selectedStudyId, setSelectedStudyId] = useState("");
  const [selectedStudyScanImageId, setSelectedStudyScanImageId] = useState("");
  const [scanTypes, setScanTypes] = useState<string[]>([]);

  const scanLength = 1000; // selectedScanLength;
  const images = useAtomValue(ImageDataAtom);
  const image = useMemo(() => images[selectedScanId], [images]);

  const tileAffine = useMemo(() => {
    if (!!image && !!scanLength) {
      return tileAffineByScanLength(image.meta, scanLength);
    } else {
      return mat4.create();
    }
  }, [scanLength, image]);

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } });
    };
    getStudyItem()
      .then((data) => {
        const scanTypes = pipe(
          data.protocols,
          O.fromNullable,
          O.flatMap(A.head),
          O.flatMap((s) => s.scans?.flatMap((v) => (v.type ? v.type : ""))),
          O.getWithDefault([] as string[]),
          F.toMutable
        );
        setScanTypes(scanTypes);
      })
      .catch((err) => console.log(err.message));
  }, [studyId]);

  useEffect(() => {
    const getStudyList = async () => {
      const data = doFilter(studyItemSchema)
        .Where((study, $) =>
          patientId ? $(study.patientId, "==", patientId) : $(f$.true)
        )
        .Where((study, $) =>
          studyId ? $(study.id, "!=", studyId) : $(f$.true)
        )
        .Done();
      return await studyApiClient.getStudyList(data, {
        queries: { containScanResult: true },
      });
    };
    getStudyList()
      .then((data) => {
        const list = pipe(
          data.value,
          A.filter((s) => {
            const scanModes = s.protocols?.flatMap(
              (v) => v.scans?.flatMap((s) => s.type)
            );
            if (!scanModes) return false;
            return match(
              pipe(scanTypes, A.intersection(scanModes), A.isNotEmpty)
            )
              .with(true, () => true)
              .otherwise(() => false);
          })
        );
        const x = pipe(
          list,
          A.map((s) => {
            return {
              key: s.id,
              ...s,
            };
          }),
          F.toMutable
        );
        setStudyList(x);
      })
      .catch((err) => console.log(err.message));
  }, [patientId, scanTypes]);

  const scanItems = useMemo(() => {
    return match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), (p) => {
        return p.scans
          .filter((s) => s.scan.id === selectedScanId)
          .map((s) => ({
            scanId: s.scan.id,
            type: s.scan.scanType,
          }));
      })
      .with(ADR.CompleteError(P.select()), (e) => {
        message.error("获取扫描信息失败");
        return A.makeEmpty<ScanQueueItem>();
      })
      .otherwise(() => A.makeEmpty<ScanQueueItem>());
  }, [protocolDetails]);

  const setRowClassName = (record: DataType) => {
    return selectedStudyId === record.id ? "selectedRow" : "";
  };
  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        setSelectedStudyId(record.id);
        if (scanItems && scanItems[0] && scanItems[0].type) {
          const scan = record.protocols?.flatMap(
            (s) => s.scans?.filter((v) => v.type === scanItems[0]!.type)
          );
          if (scan && scan[0] && scan[0].result?.image3DId) {
            setSelectedStudyScanImageId(scan[0].result.image3DId);
            console.log("image3DId", scan[0].result.image3DId);
          } else {
            message.info("该检查暂无图像");
          }
        }
      },
    };
  };
  return (
    <div className={style.main}>
      <div className={style.theme}>随访影像</div>
      <div className={style.content}>
        <div
          className={csn(
            style.left,
            showStudyListStatus ? style.show : "",
            studyList.length === 0 ? "hidden" : ""
          )}
        >
          <div
            className={csn(
              style.tableBox,
              showStudyListStatus ? style.showTable : "",
              "flex "
            )}
          >
            <div
              className={csn(
                style.table,
                !showStudyListStatus ? style.hiddenScrollbar : ""
              )}
            >
              <Table
                columns={columns}
                dataSource={studyList}
                showHeader={false}
                pagination={false}
                size="large"
                onRow={onClickRow}
                rowClassName={setRowClassName}
              />
            </div>
            <Button
              className={style.btn}
              type="text"
              onClick={() => setStudyListStatus(!showStudyListStatus)}
            >
              {!showStudyListStatus ? <DownOutlined /> : <UpOutlined />}
            </Button>
          </div>
        </div>
        <div className={style.image}>
          <div style={{ display: selectedStudyScanImageId ? "" : "none" }}>
            <Viewer
              tileId={selectedStudyScanImageId}
              image={image}
              tileAffine={tileAffine}
            />
          </div>
          <Empty
            style={{ display: selectedStudyScanImageId ? "none" : "" }}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          ></Empty>
        </div>
      </div>
    </div>
  );
};
const columns: ColumnsType<DataType> = [
  {
    title: "检查项目",
    dataIndex: "protocols",
    key: "protocols",
    width: 180,
    render: (protocols: StudyProtocolItem[]) => (
      <div>
        <Tooltip
          title={protocols
            .flatMap((v) => v.scans?.flatMap((v) => v.name))
            .join("+")}
        >
          <div className={style.scanName}>
            {protocols
              .flatMap((v) => v.scans?.flatMap((v) => v.name))
              .join("+")}
          </div>
        </Tooltip>
      </div>
    ),
  },
  {
    title: "受检时间",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (createdAt) => {
      return (
        <div>
          {createdAt ? DateTime.fromISO(createdAt).toFormat("yyyy/LL/dd") : "_"}
        </div>
      );
    },
  },
  {
    title: "受检年龄",
    dataIndex: "patientAge",
    key: "patientAge",
    render: (age) => {
      return <div>{age + "Y"}</div>;
    },
  },
  {
    title: "身高",
    dataIndex: "patientHight",
    key: "patientHight",
    render: (patientHight) => {
      return <div>{patientHight + "cm"}</div>;
    },
  },
  {
    title: "体重",
    dataIndex: "patientWeight",
    key: "patientWeight",
    render: (patientWeight) => {
      return <div>{patientWeight + "kg"}</div>;
    },
  },
];
