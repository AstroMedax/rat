import { useState } from "rat";
import { jsx } from "rat/jsx-runtime";
export default function Test() {
  const [x] = useState(0);
  return jsx("div", null, x);
}
