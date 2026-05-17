import React from 'react';
import { FiAlertCircle, FiCheck, FiX } from 'react-icons/fi';
import '../styles/ConfirmDialog.css';

function ConfirmDialog({ 
  isOpen, 
  title, 
  message, 
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm, 
  onCancel,
  type = 'warning' // 'warning', 'success', 'error', 'info'
}) {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'warning':
        return <FiAlertCircle className="dialog-icon warning" />;
      case 'success':
        return <FiCheck className="dialog-icon success" />;
      case 'error':
        return <FiX className="dialog-icon error" />;
      default:
        return <FiAlertCircle className="dialog-icon info" />;
    }
  };

  return (
    <div className="confirm-dialog-overlay">
      <div className={`confirm-dialog ${type}`}>
        <div className="dialog-header">
          {getIcon()}
          <h2>{title}</h2>
        </div>

        <div className="dialog-body">
          <p>{message}</p>
        </div>

        <div className="dialog-footer">
          {cancelText && (
            <button 
              className="btn btn-secondary"
              onClick={onCancel}
            >
              {cancelText}
            </button>
          )}
          <button 
            className={`btn btn-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'primary'}`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
