import {
  createPaymentRecord,
  getPaymentDetails,
  setPaymentStatus,
  simulatePaymentSuccess,
} from '../services/payment.service.js';

export async function createPayment(request, response) {
  const result = await createPaymentRecord(
    request.params.orderId,
    request.body.provider,
    request.user,
  );
  response.status(201).json({
    data: result,
    ...(result.payment.isSimulation
      ? {
          notice: 'SIMULATION ONLY: no real payment was processed.',
        }
      : {}),
  });
}

export async function getPayment(request, response) {
  const result = await getPaymentDetails(
    request.params.paymentId,
    request.user,
  );
  response.status(200).json({ data: result });
}

export async function updatePaymentStatus(request, response) {
  const result = await setPaymentStatus(
    request.params.paymentId,
    request.body.status,
    request.user,
  );
  response.status(200).json({ data: result });
}

export async function markSimulatedPaymentSuccessful(request, response) {
  const result = await simulatePaymentSuccess(
    request.params.paymentId,
    request.user,
  );
  response.status(200).json({
    data: result,
    simulation: true,
    notice: 'SIMULATION ONLY: no real payment or transfer occurred.',
  });
}
