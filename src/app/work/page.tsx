import { WorkList } from "@/components/work/WorkList";
import { workItems } from "@/data/work";

export const metadata = { title: "Work — MediaALT" };

export default function Page() {
  return (
    <>
      <h1 className="sr-only">Work</h1>
      <WorkList items={workItems} />
    </>
  );
}
