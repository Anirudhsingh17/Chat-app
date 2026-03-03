import React from 'react';
import Logo from './Logo';

const BackgroundLogo = () => {
    return (
        <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden opacity-[0.007] select-none">
            <Logo size={950} />
        </div>
    );
};

export default BackgroundLogo;
