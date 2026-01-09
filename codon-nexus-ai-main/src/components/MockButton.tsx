import React, { forwardRef } from 'react';

// Define the custom props for the button
interface MockButtonProps {
    children: React.ReactNode;
    size: 'small' | 'medium' | 'large';
    className?: string;
    onClick: () => void;
    title: string;
    disabled?: boolean;
    isLoading?: boolean;
    variant: 'primary' | 'secondary' | 'danger';
}

const getVariantClasses = (variant: MockButtonProps['variant']) => {
    switch (variant) {
        case 'secondary':
            return 'bg-gray-500 hover:bg-gray-600';
        case 'danger':
            return 'bg-red-600 hover:bg-red-700';
        case 'primary':
        default:
            return 'bg-indigo-600 hover:bg-indigo-700';
    }
};

const getSizeClasses = (size: MockButtonProps['size']) => {
    switch (size) {
        case 'small':
            return 'px-2 py-1 text-sm';
        case 'large':
            return 'px-6 py-3 text-lg';
        case 'medium':
        default:
            return 'px-4 py-2 text-base';
    }
};

const MockButtonImpl = forwardRef<HTMLButtonElement, MockButtonProps>(
    ({ children, size, className = '', onClick, title, disabled = false, isLoading = false, variant, ...props }, ref) => {
        const baseClasses = 'text-white font-medium rounded-lg shadow-md transition duration-150 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50';
        const variantClasses = getVariantClasses(variant);
        const sizeClasses = getSizeClasses(size);
        const disabledClasses = (disabled || isLoading) ? 'opacity-50 cursor-not-allowed' : '';
        const combinedClasses = `${baseClasses} ${variantClasses} ${sizeClasses} ${className} ${disabledClasses}`;

        return (
            <button
                ref={ref}
                className={combinedClasses}
                onClick={!disabled && !isLoading ? onClick : undefined}
                title={title}
                disabled={disabled || isLoading}
                {...props}
            >
                {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Processing...</span>
                    </div>
                ) : (
                    children
                )}
            </button>
        );
    }
);

// The type cast is the definitive fix for the forwardRef TypeScript issue
export const MockButton = MockButtonImpl as React.ForwardRefExoticComponent<MockButtonProps & React.RefAttributes<HTMLButtonElement>>;

// This is the default export used by other files
export default MockButton;
