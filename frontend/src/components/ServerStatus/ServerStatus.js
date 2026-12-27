import React, { useEffect, useState } from 'react';
import { SERVER_WAKING_EVENT } from '../../services/api';
import './ServerStatus.css';

const ServerStatus = () => {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const handle = (event) => setWaking(event.detail.waking);
    window.addEventListener(SERVER_WAKING_EVENT, handle);
    return () => window.removeEventListener(SERVER_WAKING_EVENT, handle);
  }, []);

  if (!waking) return null;

  return (
    <div className="server-status" role="status">
      <span className="server-status-spinner" aria-hidden="true"></span>
      Waking up the server. This can take up to a minute.
    </div>
  );
};

export default ServerStatus;
