import React, { FC, ReactNode, FormEvent } from "react"

interface FormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  className?: string;
}

/**
 * 送信の既定の動作（ページの移動）を止めてから onSubmit を呼ぶ form
 */
const Form: FC<FormProps> = ({ onSubmit, children, className }) => {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(event)
      }}
      className={` ${className}`}
    >
      {children}
    </form>
  )
}

export default Form
