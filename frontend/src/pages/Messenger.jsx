import { useState } from 'react';
import './Messenger.css';

export default function Messenger({ user }) {
  const [activeTab, setActiveTab] = useState('conversations'); // 'conversations' | 'requests'

  return (
    <div className="messenger-layout">
      <div className="messenger-container max-w-7xl mx-auto">
        
        {/* Left Panel: Lists & Controls */}
        <aside className="messenger-sidebar">
          {/* Tab Switches */}
          <div className="messenger-tabs glass-panel">
            <button 
              className={`msg-tab-btn ${activeTab === 'conversations' ? 'active' : ''}`}
              onClick={() => setActiveTab('conversations')}
            >
              Active Conversations
            </button>
            <button 
              className={`msg-tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              Join Requests
              <span className="msg-badge">3</span>
            </button>
          </div>

          {/* Search and Filters */}
          <div className="msg-search-wrapper">
            <span className="material-symbols-outlined msg-search-icon">search</span>
            <input 
              type="text" 
              placeholder="Search conversations..." 
              className="msg-search-input"
            />
          </div>

          {/* Chat List */}
          <div className="msg-chat-list no-scrollbar">
            {/* Chat Item (Active) */}
            <div className="chat-list-item active">
              <div className="chat-avatar-wrapper">
                <div className="chat-avatar">
                  <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuDq2HqHhtnFxgUPmpZehBfMm5IEkCx7PtDk4kkhqXDtYqUG8nIx18Ucwc9dYzHOC0uLvruBmqwW6t1OW_eOInNG5exhMlzxtfiVRW5PyFsGWYX4BBCSNl8Rx0-UBvCayWTFy20YrMOu6jI3begjXbvnhcK7ucCVgjp6whqWGUwMNWFZpp3r-qFb1QzaRKHZqjEtoXwmih4NfwpAQWJX3LDGOLkQBGNdgWcJydJ4JbYM7fP7yfahfaYHGaSKG4GiB9BOx0R2AOIpTg" alt="Avatar" />
                </div>
                <span className="status-dot online"></span>
              </div>
              <div className="chat-item-content">
                <div className="chat-item-header">
                  <h4>Bali Surf Squad</h4>
                  <span className="chat-time">12:45 PM</span>
                </div>
                <p className="chat-preview unread">Marco: Did we book the boards yet?</p>
              </div>
              <div className="chat-unread-count">2</div>
            </div>

            {/* Chat Item */}
            <div className="chat-list-item">
              <div className="chat-avatar-wrapper">
                <div className="chat-avatar">
                  <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuAdHxOGmU2Rx7JbBfNdJwwZRcIvCwx29FZxOZ-r5Z6w-ZvKNboIE_rUJsFEKvU5cMqMDoEnoyEjwzgA8Jt23pxmpnis--fLg7jbRYE-1CUQue4VcqTng8YprgSsxIRlgwpoCplY-SDC5t9Xvfuk3YRgvPj94VKtBSEovO2Yupn3PyCIUcCyEraJrPH4qSy6VyGW1qpMoMUvDrhEdxEla-dyaKD-tk8Qfoy3fULM_15QloRmZBKCjx3W_IBA_U-cvN1V1t2vxb8anA" alt="Avatar" />
                </div>
              </div>
              <div className="chat-item-content">
                <div className="chat-item-header">
                  <h4>Sara Miller</h4>
                  <span className="chat-time">Yesterday</span>
                </div>
                <p className="chat-preview">I'll send the itinerary tonight!</p>
              </div>
            </div>

            {/* Chat Item (Locked) */}
            <div className="chat-list-item locked">
              <div className="chat-avatar-wrapper">
                <div className="chat-avatar locked-avatar">
                  <span className="material-symbols-outlined">lock</span>
                </div>
              </div>
              <div className="chat-item-content">
                <div className="chat-item-header">
                  <h4 className="italic">Waiting for Approval</h4>
                </div>
                <p className="chat-preview italic">Awaiting request acceptance</p>
              </div>
            </div>
          </div>

          {/* Join Requests Preview Section */}
          <div className="join-requests-section">
            <div className="join-requests-header">
              <h3>Pending Join Requests</h3>
              <span className="material-symbols-outlined icon">groups</span>
            </div>
            
            <div className="request-card">
              <div className="request-card-user">
                <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuC9eQWw6JlONjRBKkwFKKisFmZr3egSBTGiLMAN1fnyiIbf3PSCg0HkSQ9aEbhh7YRNnYvtt88nwpj_AF2UkNy3DzvTEF114FN-iMGMcxOdlalgCOOrp-qHtFVFI__eOuG-fVH__piJBLKbrX14DqURZWKHtK-Pw0oFAo26pT-lWCsIp2qKcV4Hslt1nNtFtLfzT4GGoty4OB1nXXTaiLVJwRl0TdRNGCAK-k6G8CBQyaDySLinyJCz1pqYpu2TK9kJFoOLuSZXHw" alt="Requester" />
                <div>
                  <p className="req-name">Liam Chen</p>
                  <p className="req-trip">Tokyo Adventure</p>
                </div>
              </div>
              <p className="req-msg">"Hey! I'm a photographer based in NYC. Would love to join your Tokyo trip..."</p>
              <div className="req-actions">
                <button className="btn-accept">ACCEPT</button>
                <button className="btn-reject">REJECT</button>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Panel: Active Chat */}
        <section className="messenger-main">
          {/* Chat Header */}
          <header className="active-chat-header glass-panel">
            <div className="chat-header-info">
              <div className="chat-icon-container">
                <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 1"}}>surfing</span>
              </div>
              <div>
                <h2>Bali Surf Squad</h2>
                <p className="chat-members-active">
                  <span className="status-dot-small"></span>
                  4 Members active
                </p>
              </div>
            </div>
            <div className="chat-header-actions">
              <button className="icon-btn"><span className="material-symbols-outlined">call</span></button>
              <button className="icon-btn"><span className="material-symbols-outlined">videocam</span></button>
              <button className="icon-btn"><span className="material-symbols-outlined">info</span></button>
            </div>
          </header>

          {/* Message Thread */}
          <div className="message-thread no-scrollbar">
            <div className="date-divider">
              <span>Today</span>
            </div>

            {/* Received Message */}
            <div className="msg-row received">
              <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCcSZ5N0C9-m2yIQNiWNk3_uPc7I8FPAz1PhGVq1MohiozhOKp3A1s_wvppj_NrFa_2Rsiq5YEsYRMYMQ7XPO7htgdQxeAT2lpGAVB7dEcZULJxx-J3kl4p5DAPtv7zV7nHbxGiJ7TE-fO-i1VNuioWtgeT6a3nrQqgGbtNSJLOzB4iRnu8CTjjQDyxnAqVyzoeEUEdlOo4mektSlDbMvHS3YKHBC1k0QN-p3fnhvxVmAwJOKbdnBGDdLLRDSQM7BYwCRcq-ggRuA" alt="Contact" className="msg-avatar" />
              <div className="msg-content-wrapper">
                <div className="msg-bubble received">
                  Hey everyone! Just checked the swell forecast for Uluwatu. Looking like 4-6ft for Wednesday morning. Who's in?
                </div>
                <span className="msg-meta">Marco • 12:42 PM</span>
              </div>
            </div>

            {/* Sent Message */}
            <div className="msg-row sent">
              <div className="msg-content-wrapper">
                <div className="msg-bubble sent">
                  I'm definitely in! Already packed my 6'2. Should we meet at the trailhead around 6 AM?
                </div>
                <div className="msg-meta-sent">
                  <span>12:45 PM</span>
                  <span className="material-symbols-outlined tick-icon" style={{fontVariationSettings: "'FILL' 1"}}>done_all</span>
                </div>
              </div>
            </div>

            {/* System Info */}
            <div className="system-msg">
              <div className="sys-card">
                <span className="material-symbols-outlined">info</span>
                <span>Only accepted trip members can see this chat.</span>
              </div>
            </div>

            {/* Received Message with Image */}
            <div className="msg-row received">
              <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuB53W_7NbrL-4jyJNWE5V9DzPV3cYGQD0ArDnBypZMnJtWHV_1xFvMwRmcj8UzSsgGjyvSuQBhdwz9oFvZ1-rLemRLKZ1ziG0k8Z_NA7dfGxqa3vCgv9Dg0B5VCIEc7C52SQTVOjLI_s4tbjGQzW7IeTuRrS9lc4eFtYoem8UDhbq9ygEnacipAqycpJ8FM_P-vGW8MRVEC33NGm7-6OnSrDko5Y_VIpx6LK-KNOLcugl0fMfiocXdqyNHzfAVpbHuczcV78La8Ug" alt="Contact" className="msg-avatar" />
              <div className="msg-content-wrapper">
                <div className="msg-bubble received img-bubble">
                  <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCpUt8mq5_Kk4CqAg-QyOvi1Dor8-xT8HcjHflj09kl_vMmhTVkuL4IM0ggqi9s4uDFOWPzyX0FJ1oslgFqBvT_JIt2JxEmdm9WCyUmPOWKak6Lu5VO6bGTD19dS10n2Do1ynXjqwmSBXSjb0Bpc_27aG0GgXtW8bVo4vSgBZL7wxqRwLRHa-srlT6nXiLIqYntcbR1U1OOUhpvo5o2Cr6-MpcBkxcDasOKKEAF7L4obQXErzo6RUxuzhCNEKfEyB3iBBh-8xD-0A" alt="Media" className="msg-media-img" />
                  <p>Check the spot I found today! 🌊</p>
                </div>
                <span className="msg-meta">Sara Miller • 1:02 PM</span>
              </div>
            </div>
          </div>

          {/* Chat Input */}
          <footer className="chat-footer">
            <div className="chat-input-wrapper">
              <button className="chat-action-btn"><span className="material-symbols-outlined">add_circle</span></button>
              <textarea 
                className="chat-textarea no-scrollbar" 
                placeholder="Type your message..." 
                rows="1"
              ></textarea>
              <button className="chat-action-btn"><span className="material-symbols-outlined">mood</span></button>
              <button className="chat-send-btn primary-gradient">
                <span className="material-symbols-outlined">send</span>
              </button>
            </div>
          </footer>
        </section>

        {/* Right Panel: Social Connections & Info */}
        <aside className="messenger-right-sidebar">
          <div className="glass-panel" style={{ padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
            <h3 style={{fontFamily: 'Outfit', color: '#fff', fontSize: '1.2rem', marginBottom: '1.5rem'}}>Connections</h3>
            
            {/* Active Chat Info Preview */}
            <div className="connection-info-card" style={{ background: '#1E293B', padding: '1rem', borderRadius: '1rem', marginBottom: '2rem' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  <img src="https://ui-avatars.com/api/?name=Marco" style={{ width: '50px', borderRadius: '50%' }} alt="Marco" />
                  <div>
                    <h4 style={{ color: '#fff', margin: 0 }}>Marco</h4>
                    <span style={{ color: '#3B82F6', fontSize: '0.9rem' }}>@marco_surf <span title="Verified" style={{fontSize:'0.8rem'}}>✔️</span></span>
                  </div>
               </div>
               
               <p style={{ color: '#CBD5E1', fontSize: '0.85rem', marginBottom: '1rem' }}>"Always chasing the perfect wave!"</p>
               
               <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <span style={{ padding: '0.2rem 0.5rem', background: '#0F172A', color: '#94A3B8', borderRadius: '4px', fontSize: '0.8rem'}}>Surfing</span>
                  <span style={{ padding: '0.2rem 0.5rem', background: '#0F172A', color: '#94A3B8', borderRadius: '4px', fontSize: '0.8rem'}}>Low Budget</span>
               </div>
               <button style={{ width: '100%', background: '#3B82F6', color: '#fff', padding: '0.5rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer' }}>View Full Profile</button>
            </div>

            {/* Friends List */}
            <h4 style={{color: '#94A3B8', fontSize: '0.9rem', marginBottom: '1rem'}}>Mutual Connections (3)</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{position: 'relative'}}>
                    <img src="https://ui-avatars.com/api/?name=Sara" style={{ width: '35px', borderRadius: '50%' }} alt="Sara" />
                    <span style={{position: 'absolute', bottom: 0, right: 0, width:'10px', height:'10px', background:'#22c55e', borderRadius:'50%', border:'2px solid #0F172A'}}></span>
                  </div>
                  <div>
                    <p style={{margin: 0, color: '#fff', fontSize: '0.9rem'}}>Sara Miller</p>
                    <p style={{margin: 0, color: '#94A3B8', fontSize: '0.8rem'}}>Online</p>
                  </div>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img src="https://ui-avatars.com/api/?name=Liam" style={{ width: '35px', borderRadius: '50%' }} alt="Liam" />
                  <div>
                    <p style={{margin: 0, color: '#fff', fontSize: '0.9rem'}}>Liam Chen</p>
                    <p style={{margin: 0, color: '#94A3B8', fontSize: '0.8rem'}}>Offline</p>
                  </div>
               </div>
            </div>

          </div>
        </aside>

      </div>
    </div>
  );
}
