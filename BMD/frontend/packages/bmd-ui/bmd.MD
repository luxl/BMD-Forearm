## 分析显示

1. 骨折风险：
   左侧股骨
   右侧股骨
   双股骨

2. AHA:
   左侧股骨
   右侧股骨
   双股骨

3. 成分：
   左侧股骨
   右侧股骨
   双股骨
   正位脊柱
   全身

## 骨密度值和T值 （分析图表显示）

OrthostaticSpine 正位脊柱
LeftFemur 左侧股骨
RightFemur 右侧股骨
BiFemur 双股骨
FullBody 全身
LateralSpine 侧位脊柱
Forearm 前臂

## 报告

1.  图像 图表 骨密度 分析结果
    正位脊柱
    左侧股骨
    右侧股骨
    双股骨
    前臂

2.  图像 骨密度
    手部 矫形膝 矫形髋 侧位脊柱

3.  图像 骨密度 全身分析 BMI
    全身
    const [gatherState, setGatherState] = useState<
    "default" | "success" | "failed"

    > ("default")

        useEffect(() => {
        match([acquisitionStatus, reconState, gatherState])
          .with(["gather", true, "success"], () => {
            setAcquisitionStatus("finished")
          })
          .with(
            ["gather", true, "failed"],
            ["gather", false, "success"],
            ["gather", false, "failed"],
            () => {
              setAcquisitionStatus("default")
              setQaId(uuidv4())
            },
          )
          .otherwise(() => {})

    }, [acquisitionStatus, reconState, gatherState])
