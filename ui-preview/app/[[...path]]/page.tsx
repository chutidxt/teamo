import { Preview } from "../preview";

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return <Preview key={path.join("/")} path={`/${path.join("/")}`} />;
}
