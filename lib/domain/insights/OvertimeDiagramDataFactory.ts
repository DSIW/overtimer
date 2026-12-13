import TimeLog from "../tracking/TimeLog";
import Workday from "../accounting/Workday";
import { countedOvertimeMs } from "../accounting/overtime-balance";
import _, { groupBy, sum } from "lodash";
import * as DateFns from "date-fns";

export type OvertimeDiagramEntryDto = {
  date: Date;
  name: string;
  tooltipName: string;
  overtime: number;
  cumulated: number;
};

export default class OvertimeDiagramDataFactory {
  constructor(
    private readonly timeLogs: TimeLog[],
    private readonly now: Date
  ) {}

  createData(): OvertimeDiagramEntryDto[] {
    const workdays = Workday.fromTimeLogs(this.timeLogs);

    const allSameYear =
      _.uniq(workdays.map((it) => it.format("yyyy"))).length === 1;

    const groupedByWeek = groupBy(workdays, (workday) =>
      // ISO weeks start on Monday; "R" is the year the week belongs to.
      workday.format(allSameYear ? "RRRR-II" : "MM/yyyy")
    );

    const entries: OvertimeDiagramEntryDto[] = [];

    Object.entries(groupedByWeek).forEach(([_week, workdays]) => {
      const overtimes = workdays.map((it) => countedOvertimeMs(it, this.now));
      const overtimeSum = sum(overtimes);

      const workday = workdays[0];
      const name = workday.format(allSameYear ? "II" : "MMM yyyy");

      const diagramEntryDto: OvertimeDiagramEntryDto = {
        date: workday.getStartTime(),
        name,
        tooltipName: allSameYear ? `CW ${name}` : name,
        overtime: overtimeSum,
        cumulated: 0,
      };

      entries.push(diagramEntryDto);
    });

    const sorted = this.sortByTime(entries);

    return this.cumulate(sorted);
  }

  private cumulate(
    entries: OvertimeDiagramEntryDto[]
  ): OvertimeDiagramEntryDto[] {
    let overtimeCum = 0;
    return entries.map((entry) => {
      overtimeCum = overtimeCum + entry.overtime;
      return {
        ...entry,
        cumulated: overtimeCum,
      };
    });
  }

  private sortByTime(entries: OvertimeDiagramEntryDto[]) {
    return entries.sort((a, b) => {
      return DateFns.compareAsc(a.date, b.date);
    });
  }
}
