// "Register" button that opens the event's registration form (e.g. a Google Form)
// in a new tab. Reads event.registrationLink; the backend will store that field.
// Only https links are used, so a stored "javascript:" or plain-http URL can't run.

export const getRegistrationUrl = (event) => {
  const url = (event?.registrationLink || '').trim();
  return /^https:\/\//i.test(url) ? url : null;
};

const RegisterLink = ({ event }) => {
  const url = getRegistrationUrl(event);

  if (!url) {
    return (
      <button
        type="button"
        className="btn btn-sm btn-outline"
        disabled
        title="The registration form hasn't been added for this event yet"
      >
        📝 Register
      </button>
    );
  }

  return (
    <a
      id={`register-link-${event._id}`}
      className="btn btn-sm btn-primary"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      📝 Register ↗
    </a>
  );
};

export default RegisterLink;
