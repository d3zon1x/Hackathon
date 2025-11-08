import React from 'react';
import logo from '../../assets/logo.svg';
import './LogoLoader.css';

export const LogoLoader = ({ isLoading }) => {
  if (!isLoading) return null;

  return (
    <div className="logo-loader-overlay">
      <img src={logo} className="logo-pulse" alt="logo" />
    </div>
  );
};
