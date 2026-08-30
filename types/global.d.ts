// Iconify web component ambient types
import "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "iconify-icon": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          icon: string;
          width?: string | number;
          height?: string | number;
          rotate?: string | number;
          flip?: string;
          inline?: boolean;
          class?: string;
        },
        HTMLElement
      >;
    }
  }
}
