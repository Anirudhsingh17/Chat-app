import { useId } from 'react';

const Logo = ({ size = 60, className = "", opacity = 1 }) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            style={{ opacity }}
        >
            {/* Main Flat Bubble */}
            <path
                d="M10 40C10 23.4315 23.4315 10 40 10H70C86.5685 10 100 23.4315 100 40V50C100 66.5685 86.5685 80 70 80H45L25 95V80C16.7157 80 10 73.2843 10 65V40Z"
                fill="currentColor"
            />

            {/* Inner White Bubble */}
            <path
                d="M25 35C25 30.0294 29.0294 26 34 26H76C80.9706 26 85 30.0294 85 35V55C85 59.9706 80.9706 64 76 64H50L35 72V64C29.4772 64 25 59.5228 25 54V35Z"
                fill="#0a0a0a"
            />

            {/* Dots */}
            <circle cx="45" cy="45" r="3.5" fill="#ff3300" />
            <circle cx="55" cy="45" r="3.5" fill="#ff3300" opacity="0.6" />
            <circle cx="65" cy="45" r="3.5" fill="#ff3300" opacity="0.2" />
        </svg>
    );
};

export default Logo;
