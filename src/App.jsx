import { useState, useEffect } from 'react'
import './App.css'
import logo from './logo/logo.jpeg'

function App() {
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState('home') // home, scanning, connected, sending, receiving, accept
  const [senderAmount, setSenderAmount] = useState('')
  const [receiverAmount, setReceiverAmount] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [connectedUsers, setConnectedUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [transactionHash, setTransactionHash] = useState('')
  const [isReceiver, setIsReceiver] = useState(false)
  const [feeAmount, setFeeAmount] = useState(0)
  const [netAmount, setNetAmount] = useState(0)
  const [isConnected, setIsConnected] = useState(false)
  const [scanCount, setScanCount] = useState(0)

  useEffect(() => {
    // Check if this is a receiver page (from URL parameter)
    const urlParams = new URLSearchParams(window.location.search)
    const role = urlParams.get('role')
    const txHash = urlParams.get('tx')
    const amount = urlParams.get('amount')
    
    if (role === 'receiver') {
      setIsReceiver(true)
      setPage('accept')
      // If transaction data is in URL, store it
      if (txHash && amount) {
        localStorage.setItem('pendingTransaction', JSON.stringify({
          amount: amount,
          hash: txHash,
          from: 'David',
          status: 'completed',
          timestamp: Date.now()
        }))
      }
    }

    // Simulate loading screen
    setTimeout(() => {
      setLoading(false)
    }, 2000)
  }, [])

  const generateSolanaAddress = () => {
    // Generate realistic Solana transaction signature (base58, 88 chars)
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
    let address = ''
    for (let i = 0; i < 88; i++) {
      address += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return address
  }

  // Check for incoming transactions from sender
  useEffect(() => {
    if (isReceiver && page === 'receiving') {
      const checkInterval = setInterval(() => {
        const pendingTx = localStorage.getItem('pendingTransaction')
        if (pendingTx) {
          const tx = JSON.parse(pendingTx)
          if (tx.status === 'completed' && tx.amount) {
            setReceiverAmount(tx.amount)
            const txHash = tx.hash || generateSolanaAddress()
            setTransactionHash(txHash)
            setPage('receiving-confirm')
            // Auto-proceed to success after processing
            setTimeout(() => {
              setPage('received-success')
              localStorage.removeItem('pendingTransaction')
            }, 3000)
          }
        }
      }, 500)
      return () => clearInterval(checkInterval)
    }
  }, [isReceiver, page])

  const handleScan = () => {
    setIsScanning(true)
    setPage('scanning')
    
    // Simulate WiFi scanning - first scan shows David, second scan shows Alex
    setTimeout(() => {
      setIsScanning(false)
      
      // Available users to find
      const availableUsers = [
        { name: 'David', id: 'david123' },
        { name: 'Alex', id: 'alex456' }
      ]
      
      // Find next user that's not already connected
      setConnectedUsers(prevUsers => {
        const existingIds = prevUsers.map(u => u.id)
        const newUser = availableUsers.find(u => !existingIds.includes(u.id))
        
        if (newUser) {
          setIsConnected(true)
          return [...prevUsers, newUser]
        }
        // If all users are already connected, don't add duplicates
        return prevUsers
      })
      
      setPage('home') // Return to home to show users in the WiFi section
    }, 2000)
  }

  const handleConnect = (user) => {
    setSelectedUser(user)
    setIsConnected(true)
    // Generate connection URL for receiver
    const receiverUrl = `${window.location.origin}${window.location.pathname}?role=receiver`
    // In real app, this would be sent via WiFi
    // Store connection info for receiver
    localStorage.setItem('connectionOffer', JSON.stringify({ from: user.name, timestamp: Date.now() }))
    
    // Show connection modal with instructions
    const modal = document.createElement('div')
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.8); z-index: 10000;
      display: flex; align-items: center; justify-content: center;
      padding: 20px;
    `
    modal.innerHTML = `
      <div style="background: #1F2937; border-radius: 20px; padding: 30px; max-width: 400px; text-align: center; border: 1px solid #374151;">
        <h2 style="margin-bottom: 20px; color: #fff;">Connection Established!</h2>
        <p style="margin-bottom: 20px; color: #9CA3AF;">Open this URL on the receiver device:</p>
        <div style="background: #111827; padding: 15px; border-radius: 10px; margin-bottom: 20px; word-break: break-all; font-size: 12px; color: #818CF8; border: 1px solid #374151;">
          ${receiverUrl}
        </div>
        <button onclick="this.closest('div[style*=\"position: fixed\"]').remove()" 
                style="background: #6366F1; color: white; border: none; padding: 12px 24px; border-radius: 10px; cursor: pointer; font-size: 16px; width: 100%; font-weight: 600;">
          Got it!
        </button>
      </div>
    `
    document.body.appendChild(modal)
    modal.querySelector('button').onclick = () => {
      document.body.removeChild(modal)
      setPage('sending')
    }
  }

  const handleSend = () => {
    if (!senderAmount || parseFloat(senderAmount) <= 0) {
      alert('Please enter a valid amount')
      return
    }
    
    // Calculate fee (2% of send amount)
    const sendAmount = parseFloat(senderAmount)
    const fee = sendAmount * 0.02
    const net = sendAmount - fee
    
    setFeeAmount(fee)
    setNetAmount(net)
    
    const hash = generateSolanaAddress()
    setTransactionHash(hash)
    
    // Store transaction for receiver device (receiver gets the net amount after fees)
    localStorage.setItem('pendingTransaction', JSON.stringify({
      amount: net.toFixed(2), // Net amount after fee
      originalAmount: sendAmount.toFixed(2),
      fee: fee.toFixed(2),
      hash: hash,
      from: selectedUser?.name || 'Unknown',
      status: 'pending',
      timestamp: Date.now()
    }))
    
    setPage('sending-confirm')
    
    // Simulate transaction processing
    setTimeout(() => {
      setPage('success')
      // Update transaction status
      localStorage.setItem('pendingTransaction', JSON.stringify({
        amount: net.toFixed(2),
        originalAmount: sendAmount.toFixed(2),
        fee: fee.toFixed(2),
        hash: hash,
        from: selectedUser?.name || 'Unknown',
        status: 'completed',
        timestamp: Date.now()
      }))
    }, 3000)
  }

  const handleAcceptConnection = () => {
    setPage('receiving')
  }

  const handleReceive = () => {
    // Check if there's a pending transaction from sender
    const pendingTx = localStorage.getItem('pendingTransaction')
    let txHash = ''
    let amount = receiverAmount
    
    if (pendingTx) {
      const tx = JSON.parse(pendingTx)
      if (tx.status === 'pending' || tx.status === 'completed') {
        amount = tx.amount
        txHash = tx.hash
        setReceiverAmount(tx.amount)
      }
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount')
      return
    }
    
    if (!txHash) {
      txHash = generateSolanaAddress()
    }
    
    setTransactionHash(txHash)
    setPage('receiving-confirm')
    
    // Simulate transaction processing
    setTimeout(() => {
      setPage('received-success')
      // Clear pending transaction
      localStorage.removeItem('pendingTransaction')
    }, 3000)
  }

  // Loading Screen
  if (loading) {
    return (
      <div className="loading-screen dark-theme">
        <img src={logo} alt="PayNet Logo" className="loading-logo" />
        <div className="loading-spinner"></div>
      </div>
    )
  }

  // Accept Connection Page (Receiver)
  if (page === 'accept') {
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <h1>PayNet</h1>
        </div>
        <div className="app-content">
          <div className="connection-offer-card">
            <div className="offer-icon">📱</div>
            <h2>Connection Offer</h2>
            <p>You have received a connection request</p>
            <div className="offer-actions">
              <button className="btn-primary" onClick={handleAcceptConnection}>
                Accept Connection
              </button>
              <button className="btn-secondary" onClick={() => setPage('home')}>
                Decline
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Receiving Page
  if (page === 'receiving') {
    // Check for pending transaction
    const pendingTx = localStorage.getItem('pendingTransaction')
    const waitingForPayment = pendingTx && JSON.parse(pendingTx).status === 'completed'
    
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <button className="back-btn" onClick={() => setPage('accept')}>←</button>
          <h1>Receive Money</h1>
        </div>
        <div className="app-content">
          {waitingForPayment ? (
            <div className="waiting-payment">
              <div className="waiting-icon">⏳</div>
              <h2>Waiting for Payment...</h2>
              <p>Please wait while the payment is being processed.</p>
            </div>
          ) : (
            <>
              <div className="money-card">
                <label>Amount to Receive</label>
                <div className="input-group">
                  <span className="currency">$</span>
                  <input
                    type="number"
                    value={receiverAmount}
                    onChange={(e) => setReceiverAmount(e.target.value)}
                    placeholder="0.00"
                    className="money-input"
                  />
                </div>
              </div>
              <button className="btn-primary btn-large" onClick={handleReceive}>
                Receive Payment
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  // Receiving Confirmation
  if (page === 'receiving-confirm') {
    const pendingTx = localStorage.getItem('pendingTransaction')
    let txData = null
    if (pendingTx) {
      txData = JSON.parse(pendingTx)
    }
    
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <h1>PayNet</h1>
        </div>
        <div className="app-content">
          <div className="transaction-card">
            <div className="transaction-icon processing">⏳</div>
            <h2>Processing Transaction</h2>
            <div className="transaction-details">
              <div className="detail-row">
                <span>Amount Received:</span>
                <span className="amount-large">${receiverAmount}</span>
              </div>
              {txData && txData.originalAmount && (
                <>
                  <div className="detail-row">
                    <span>Original Amount:</span>
                    <span>${txData.originalAmount}</span>
                  </div>
                  <div className="detail-row">
                    <span>Fee Deducted:</span>
                    <span className="fee-text">-${txData.fee}</span>
                  </div>
                </>
              )}
              <div className="detail-row">
                <span>From:</span>
                <span>{txData?.from || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <span>Transaction Hash:</span>
                <span className="hash">{transactionHash}</span>
              </div>
              <div className="detail-row">
                <span>Network:</span>
                <span>Solana</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Received Success
  if (page === 'received-success') {
    const pendingTx = localStorage.getItem('pendingTransaction')
    let txData = null
    if (pendingTx) {
      txData = JSON.parse(pendingTx)
    }
    
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <h1>PayNet</h1>
        </div>
        <div className="app-content">
          <div className="transaction-card success">
            <div className="transaction-icon">✅</div>
            <h2>Payment Received!</h2>
            <div className="transaction-details">
              <div className="detail-row">
                <span>Amount Received:</span>
                <span className="amount-large">${receiverAmount}</span>
              </div>
              {txData && txData.originalAmount && (
                <>
                  <div className="detail-row">
                    <span>Original Amount:</span>
                    <span>${txData.originalAmount}</span>
                  </div>
                  <div className="detail-row">
                    <span>Fee Deducted (2%):</span>
                    <span className="fee-text">-${txData.fee}</span>
                  </div>
                </>
              )}
              <div className="detail-row">
                <span>From:</span>
                <span>{txData?.from || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <span>Transaction Hash:</span>
                <span className="hash">{transactionHash}</span>
              </div>
              <div className="detail-row">
                <span>Network:</span>
                <span>Solana</span>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <span className="status-success">Confirmed</span>
              </div>
            </div>
            <button className="btn-primary btn-large" onClick={() => {
              setPage('home')
              setReceiverAmount('')
              setIsReceiver(false)
            }}>
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Scanning Page
  if (page === 'scanning') {
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <button className="back-btn" onClick={() => setPage('home')}>←</button>
          <h1>Scanning WiFi</h1>
        </div>
        <div className="app-content">
          <div className="scanning-animation">
            <div className="wifi-icon">📶</div>
            <div className="scanning-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <p>Searching for nearby devices...</p>
          </div>
        </div>
      </div>
    )
  }

  // Connected Page (not used anymore, users shown on home page)
  if (page === 'connected') {
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <button className="back-btn" onClick={() => setPage('home')}>←</button>
          <h1>Connected Devices</h1>
        </div>
        <div className="app-content">
          <div className="device-list">
            {connectedUsers.map((user) => (
              <div key={user.id} className="device-item" onClick={() => handleConnect(user)}>
                <div className="device-avatar">{user.name[0]}</div>
                <div className="device-info">
                  <h3>{user.name}</h3>
                  <p>Ready to connect</p>
                </div>
                <div className="device-status">●</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Sending Page
  if (page === 'sending') {
    const sendAmount = senderAmount ? parseFloat(senderAmount) : 0
    const fee = sendAmount * 0.02
    const net = sendAmount - fee
    
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <button className="back-btn" onClick={() => setPage('home')}>←</button>
          <h1>Send Money</h1>
        </div>
        <div className="app-content">
          <div className="money-card">
            <label>Amount to Send</label>
            <div className="input-group">
              <span className="currency">$</span>
              <input
                type="number"
                value={senderAmount}
                onChange={(e) => setSenderAmount(e.target.value)}
                placeholder="0.00"
                className="money-input"
              />
            </div>
          </div>
          {senderAmount && sendAmount > 0 && (
            <div className="fee-breakdown">
              <div className="fee-row">
                <span>Transfer Fee (2%):</span>
                <span className="fee-amount">-${fee.toFixed(2)}</span>
              </div>
              <div className="fee-row net">
                <span>Receiver Gets:</span>
                <span className="net-amount">${net.toFixed(2)}</span>
              </div>
            </div>
          )}
          <div className="recipient-info">
            <p>To: <strong>{selectedUser?.name || 'Select User'}</strong></p>
          </div>
          <button className="btn-primary btn-large" onClick={handleSend}>
            Send Payment
          </button>
        </div>
      </div>
    )
  }

  // Sending Confirmation
  if (page === 'sending-confirm') {
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <h1>PayNet</h1>
        </div>
        <div className="app-content">
          <div className="transaction-card">
            <div className="transaction-icon processing">⏳</div>
            <h2>Processing Transaction</h2>
            <div className="transaction-details">
              <div className="detail-row">
                <span>Amount Sent:</span>
                <span>${senderAmount}</span>
              </div>
              <div className="detail-row">
                <span>Transfer Fee (2%):</span>
                <span className="fee-text">-${feeAmount.toFixed(2)}</span>
              </div>
              <div className="detail-row">
                <span>Receiver Gets:</span>
                <span className="net-amount-text">${netAmount.toFixed(2)}</span>
              </div>
              <div className="detail-row">
                <span>To:</span>
                <span>{selectedUser?.name || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <span>Transaction Hash:</span>
                <span className="hash">{transactionHash}</span>
              </div>
              <div className="detail-row">
                <span>Network:</span>
                <span>Solana</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Success Page
  if (page === 'success') {
    return (
      <div className="mobile-app dark-theme">
        <div className="app-header">
          <h1>PayNet</h1>
        </div>
        <div className="app-content">
          <div className="transaction-card success">
            <div className="transaction-icon">✅</div>
            <h2>Payment Sent!</h2>
            <div className="transaction-details">
              <div className="detail-row">
                <span>Amount Sent:</span>
                <span className="amount-large">${senderAmount}</span>
              </div>
              <div className="detail-row">
                <span>Transfer Fee (2%):</span>
                <span className="fee-text">-${feeAmount.toFixed(2)}</span>
              </div>
              <div className="detail-row">
                <span>Receiver Gets:</span>
                <span className="net-amount-text">${netAmount.toFixed(2)}</span>
              </div>
              <div className="detail-row">
                <span>To:</span>
                <span>{selectedUser?.name || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <span>Transaction Hash:</span>
                <span className="hash">{transactionHash}</span>
              </div>
              <div className="detail-row">
                <span>Network:</span>
                <span>Solana</span>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <span className="status-success">Confirmed</span>
              </div>
            </div>
            <button className="btn-primary btn-large" onClick={() => {
              setPage('home')
              setSenderAmount('')
              setReceiverAmount('')
              setSelectedUser(null)
              setFeeAmount(0)
              setNetAmount(0)
            }}>
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Home Page
  return (
    <div className="mobile-app dark-theme">
      <div className="app-header">
        <div className="header-top">
          <h1>PayNet</h1>
          {connectedUsers.length > 0 ? (
            <button className="btn-connected" onClick={() => {
              if (connectedUsers.length === 1) {
                handleConnect(connectedUsers[0])
              } else {
                setPage('home')
              }
            }}>
              <span className="connected-dot"></span>
              Connected to SOL
            </button>
          ) : (
            <button className="btn-connected disabled">
              <span className="connected-dot"></span>
              Not Connected
            </button>
          )}
        </div>
        <p className="header-subtitle">Choose Amount and recipient</p>
      </div>
      <div className="app-content">
        <div className="money-card">
          <label>You Send:</label>
          <div className="input-group">
            <span className="currency">$</span>
            <input
              type="number"
              value={senderAmount}
              onChange={(e) => setSenderAmount(e.target.value)}
              placeholder="0.00"
              className="money-input"
            />
          </div>
        </div>
        
        <div className="money-card">
          <label>User Receives:</label>
          <div className="input-group">
            <span className="currency">$</span>
            <input
              type="number"
              value={receiverAmount}
              onChange={(e) => setReceiverAmount(e.target.value)}
              placeholder="0.00"
              className="money-input"
            />
          </div>
        </div>

        <div className="wifi-section">
          <h3 className="wifi-section-title">Users in same Wi-Fi:</h3>
          {connectedUsers.length > 0 ? (
            <div className="device-list">
              {connectedUsers.map((user) => (
                <div key={user.id} className="device-item" onClick={() => handleConnect(user)}>
                  <div className="device-avatar">{user.name[0]}</div>
                  <div className="device-info">
                    <h3>{user.name}</h3>
                    <p>Ready to connect</p>
                  </div>
                  <div className="device-status">●</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-users-found">
              <p>No Users Found...</p>
            </div>
          )}
          <button className="btn-scan" onClick={handleScan}>
            Scan Now
          </button>
        </div>
      </div>
    </div>
  )
}

export default App
