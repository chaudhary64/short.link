import Hint from "./Hint";

const Button = ({
  as: Component = "button",
  type = "button",
  variant = "primary",
  size = "medium",
  disabled = false,
  tooltip = "",
  className = "",
  children,
  ...props
}) => {
  const variants = {
    primary: "g-btn",
    secondary: "g-btn g-btn-line",
    ghost: "g-btn-ghost",
    destructive: "g-btn g-btn-red",
  };

  const sizes = {
    small: "g-btn-sm",
    medium: "",
    large: "g-btn-lg",
  };

  const cls = `g-btn-common ${variants[variant]} ${sizes[size]} ${className}`;

  const button = (
    <Component
      className={cls}
      {...(Component === "button"
        ? { type, disabled }
        : { "aria-disabled": disabled })}
      {...props}
    >
      {children}
    </Component>
  );

  return <Hint text={tooltip}>{button}</Hint>;
};

export default Button;
