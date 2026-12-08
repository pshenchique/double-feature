import styled from "styled-components";

export type Gap = "null" | "xs" | "s" | "m" | "l" | "xl";

const spacing: Record<Gap, string> = {
  null: "0px",
  xs: "6px",
  s: "12px",
  m: "18px",
  l: "24px",
  xl: "36px",
};

const getSpacing = (gap: Gap = "s") => spacing[gap];

type StackProps = {
  gap?: Gap;
  hor?: "left" | "center" | "right" | "around" | "between";
  ver?: "top" | "center" | "bottom" | "around" | "between";
  fill_width?: boolean;
  fill_height?: boolean;
  padding_hor?: Gap;
  padding_ver?: Gap;
};

const Stack = styled.div<StackProps>`
  display: flex;

  padding-inline: ${(props) => getSpacing(props.padding_hor ?? "null")};
  padding-block: ${(props) => getSpacing(props.padding_ver ?? "null")};

  ${(props) => props.fill_width && "width: 100%;"}
  ${(props) => props.fill_height && "height: 100%;"}

  box-sizing: border-box;
`;

export const HStack = styled(Stack)`
  flex-direction: row;
  column-gap: ${(props) => getSpacing(props.gap)};

  align-items: ${(props) => {
    if (props.ver === "top") return "flex-start";
    if (props.ver === "bottom") return "flex-end";
    return "center";
  }};

  justify-content: ${(props) => {
    if (props.hor === "left") return "flex-start";
    if (props.hor === "right") return "flex-end";
    if (props.hor === "around") return "space-around";
    if (props.hor === "between") return "space-between";
    return "center";
  }};
`;

export const VStack = styled(Stack)`
  flex-direction: column;
  row-gap: ${(props) => getSpacing(props.gap)};

  align-items: ${(props) => {
    if (props.hor === "left") return "flex-start";
    if (props.hor === "right") return "flex-end";
    return "center";
  }};

  justify-content: ${(props) => {
    if (props.ver === "top") return "flex-start";
    if (props.ver === "bottom") return "flex-end";
    if (props.ver === "around") return "space-around";
    if (props.ver === "between") return "space-between";
    return "center";
  }};
`;
