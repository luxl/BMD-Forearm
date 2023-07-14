import GrayImg from "@assets/imgs/colorize/gray-colormap.png";
import HotMetalImg from "@assets/imgs/colorize/hot-metal.png";
import JetImg from "@assets/imgs/colorize/jet.png";
import RainbowImg from "@assets/imgs/colorize/rainbow.png";

export type ColorMapType = "gray" | "rainbow" | "jet" | "hotMetal";
export interface ColorizeMap {
  name: ColorMapType;
  url: string;
}

export const colorize: ColorizeMap[] = [
  {
    name: "gray",
    url: GrayImg,
  },
  {
    name: "rainbow",
    url: RainbowImg,
  },
  {
    name: "jet",
    url: JetImg,
  },
  {
    name: "hotMetal",
    url: HotMetalImg,
  },
];

// export const colormapMap: Record<ColorMapType, string> = {};
