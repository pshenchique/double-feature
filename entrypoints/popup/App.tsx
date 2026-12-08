import styled from "styled-components";

const Panel = styled.main`
  box-sizing: border-box;
  min-width: 280px;
  min-height: 180px;
  padding: 22px;
  background: #202830;
  color: #d8e0e6;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
`;
const Eyebrow = styled.span`
  color: #00c030;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.14em;
`;
const Heading = styled.h1`
  margin: 7px 0 9px;
  color: #fff;
  font-size: 22px;
  line-height: 1.1;
`;
const Copy = styled.p`
  margin: 0;
  color: #afbdc6;
  font-size: 13px;
  line-height: 1.5;
  b {
    color: #fff;
  }
`;
const Privacy = styled.div`
  margin-top: 17px;
  padding-top: 11px;
  border-top: 1px solid #38454e;
  color: #82939f;
  font-size: 11px;
`;

function App() {
  return (
    <Panel>
      <Eyebrow>DOUBLE FEATURE</Eyebrow>
      <Heading>Find your film match.</Heading>
      <Copy>
        Open any Letterboxd member profile and select <b>Compare taste</b> to
        see your compatibility.
      </Copy>
      <Privacy>Your ratings stay in your browser.</Privacy>
    </Panel>
  );
}

export default App;
