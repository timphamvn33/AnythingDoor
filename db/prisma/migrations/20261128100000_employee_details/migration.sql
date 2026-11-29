CREATE TYPE "EmployeeOffReason" AS ENUM ('on_leave', 'sick_leave', 'not_notified');

ALTER TABLE "Employee"
  ADD COLUMN "birthday" DATE,
  ADD COLUMN "position" TEXT NOT NULL DEFAULT 'waiter',
  ADD COLUMN "shiftDays" "Weekday"[],
  ADD COLUMN "shiftStart" TEXT,
  ADD COLUMN "shiftEnd" TEXT,
  ADD COLUMN "isWorking" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "offReason" "EmployeeOffReason";
