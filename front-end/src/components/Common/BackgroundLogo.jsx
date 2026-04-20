import React from 'react';
import Logo from './Logo';

const BackgroundLogo = () => {
    return (
        <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden opacity-[0.015] select-none">
            <div className="transform -translate-x-[4%] -rotate-6">
                <Logo size={1050} />
            </div>
        </div>
    );
};

export default BackgroundLogo;
