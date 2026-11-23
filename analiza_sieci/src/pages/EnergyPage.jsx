import EnergyDashboard from "../components/energy/EnergyDashboard.jsx";

export default function EnergyPage({
  deviceId,
  meterSerial,
  from,
  to,
  compensationAddress,
  crmMail,
  crmPhone,
}) {
  return (
    <EnergyDashboard
      initialDeviceId={deviceId > 0 ? deviceId : null}
      initialMeterSerial={meterSerial || null}
      initialFrom={from || null}
      initialTo={to || null}
      compensationAddress={compensationAddress || null}
      crmMail={crmMail || ""}
      crmPhone={crmPhone || ""}
    />
  );
}
