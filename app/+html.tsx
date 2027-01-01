import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren, ReactNode } from "react";

type RootProps = PropsWithChildren<{
  headNodes?: ReactNode;
  bodyNodes?: ReactNode;
}>;

export default function Root({ children, headNodes, bodyNodes }: RootProps) {
  return (
    <html lang="en">
      <head>
        {headNodes}
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="WIRD" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <script src="/register-sw.js" defer />
        <link rel="apple-touch-icon" href="/icons/icon-1024.png" />
        <ScrollViewStyleReset />
      </head>
      <body>
        {bodyNodes}
        {children}
      </body>
    </html>
  );
}
