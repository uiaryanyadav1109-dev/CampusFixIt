import * as React from "react"
import { ReportDetailClient } from "./ReportDetailClient"

export function generateStaticParams() {
  return [
    { id: "rep-101" },
    { id: "rep-102" },
    { id: "rep-103" },
    { id: "rep-104" },
  ]
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ReportDetailClient reportId={id} />
}
