import "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "emoji-picker": any;
    }
  }
}
