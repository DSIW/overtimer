import * as DateFns from "date-fns";
import TimeLogTestFactory from "../../../domain/TimeLogTestFactory";
import { HOUR } from "../../../domain/time-constants";
import OvertimeDiagramDataFactory from "./OvertimeDiagramDataFactory";

const DAY = DateFns.parseISO("2022-08-01");

describe("OvertimeDiagramDataFactory", () => {
  describe("getData()", () => {
    it("groups by week", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        9
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.addDays(DAY, 1),
        "09:00:00",
        9
      );
      const timeLog3 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.addWeeks(DAY, 1),
        "09:00:00",
        9
      );

      const timeLogDiagram = new OvertimeDiagramDataFactory([
        timeLog,
        timeLog2,
        timeLog3,
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          date: timeLog.startTime,
          name: "31",
          overtime: 2 * HOUR,
          tooltipName: "CW 31",
          cumulated: 2 * HOUR,
        },
        {
          date: timeLog3.startTime,
          name: "32",
          overtime: 1 * HOUR,
          tooltipName: "CW 32",
          cumulated: 3 * HOUR,
        },
      ]);
    });

    it("uses Monday-start weeks: a Sunday belongs to the week before", () => {
      const data = new OvertimeDiagramDataFactory(
        ["2022-08-07", "2022-08-08"].map((date) =>
          TimeLogTestFactory.testFulfilledTimeLog(
            DateFns.parseISO(date),
            "09:00:00",
            9
          )
        )
      ).createData();

      expect(data.map((it) => it.name)).toEqual(["31", "32"]);
    });

    it("does not merge late December with early January", () => {
      const data = new OvertimeDiagramDataFactory(
        ["2024-01-02", "2024-12-31"].map((date) =>
          TimeLogTestFactory.testFulfilledTimeLog(
            DateFns.parseISO(date),
            "09:00:00",
            9
          )
        )
      ).createData();

      expect(data.map((it) => it.name)).toEqual(["01", "01"]);
      expect(data.map((it) => it.cumulated)).toEqual([HOUR, 2 * HOUR]);
    });

    it("groups by month if more than one year", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        9
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.addYears(DAY, 1),
        "09:00:00",
        9
      );

      const timeLogDiagram = new OvertimeDiagramDataFactory([
        timeLog,
        timeLog2,
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          date: timeLog.startTime,
          name: "Aug 2022",
          overtime: 1 * HOUR,
          tooltipName: "Aug 2022",
          cumulated: 1 * HOUR,
        },
        {
          date: timeLog2.startTime,
          name: "Aug 2023",
          overtime: 1 * HOUR,
          tooltipName: "Aug 2023",
          cumulated: 2 * HOUR,
        },
      ]);
    });

    it("lists periods chronologically with a running total of signed over/undertime", () => {
      // more than one year, so periods are calendar months
      const august2022 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        10
      );
      const january2023 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.parseISO("2023-01-10"),
        "09:00:00",
        5
      );
      const march2023 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.parseISO("2023-03-15"),
        "09:00:00",
        9
      );

      const timeLogDiagram = new OvertimeDiagramDataFactory([
        march2023,
        august2022,
        january2023,
      ]);

      expect(
        timeLogDiagram.createData().map(({ name, overtime, cumulated }) => ({
          name,
          overtime,
          cumulated,
        }))
      ).toEqual([
        { name: "Aug 2022", overtime: 2 * HOUR, cumulated: 2 * HOUR },
        { name: "Jan 2023", overtime: -3 * HOUR, cumulated: -1 * HOUR },
        { name: "Mar 2023", overtime: 1 * HOUR, cumulated: 0 },
      ]);
    });

    it("sums the over/undertime of all workdays in one period", () => {
      const timeLogDiagram = new OvertimeDiagramDataFactory([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 10),
        TimeLogTestFactory.testFulfilledTimeLog(
          DateFns.addDays(DAY, 3),
          "09:00:00",
          7
        ),
        TimeLogTestFactory.testFulfilledTimeLog(
          DateFns.parseISO("2023-01-10"),
          "09:00:00",
          8
        ),
      ]);

      expect(timeLogDiagram.createData()[0]).toMatchObject({
        name: "Aug 2022",
        overtime: 1 * HOUR,
      });
    });
  });
});
