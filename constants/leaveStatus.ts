export enum LeaveStatus {
  APPROVED = 'APPROVED',
  PENDING = 'PENDING',
  DISAPPROVED = 'DISAPPROVED',
}

export const LeaveStatusesLabels = {
  [LeaveStatus.APPROVED]: 'Zaakceptowany',
  [LeaveStatus.PENDING]: 'Oczekuje na akceptację',
  [LeaveStatus.DISAPPROVED]: 'Odrzucony',
};

export const LeaveStatusesValues = Object.values(LeaveStatus).map((status) => ({
  label: LeaveStatusesLabels[status],
  value: status as string,
}));
