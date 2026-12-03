/**
 * The default notification service.
 *
 * It writes a single, deliberately minimal line to the log: the prescription
 * id, the customer id and the new status. No document content, no file name
 * and no storage path ever reach the log.
 */
export const logNotificationService = {
  async notifyPrescriptionStatusChanged(event) {
    console.log(
      '[notification] prescription ' +
        event.prescriptionId +
        ' for customer ' +
        event.userId +
        ' is now ' +
        event.status,
    );
  },
};

/** The notification service the API uses. */
export function getNotificationService() {
  return logNotificationService;
}
