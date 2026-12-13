import { Component, type ReactNode } from 'react'
import ProblemScreen from './ProblemScreen'

type ErrorBoundaryProps = { children: ReactNode }

export default class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <ProblemScreen
        title="Something went wrong"
        body="Moves couldn’t open this page. Nothing in your journal was lost."
      />
    )
  }
}