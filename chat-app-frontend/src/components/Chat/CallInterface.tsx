import React, { useRef, useEffect, useState } from 'react';
import { socket } from '../../socket';
import { callAPI } from '../../utils/api';
import { useAuth } from '../../Contexts/AuthContext';

interface CallInterfaceProps {
  callId: string;
  isVideo: boolean;
  onCallEnd: () => void;
}

const CallInterface: React.FC<CallInterfaceProps> = ({
  callId,
  isVideo,
  onCallEnd
}) => {
  const { user } = useAuth();
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting');
  const peerConnection = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    initializeCall();
    return () => {
      cleanupCall();
    };
  }, [callId, isVideo]);

  const initializeCall = async () => {
    try {
      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: isVideo,
        audio: true
      });
      
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Create peer connection
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          // Add your TURN servers here for production
        ]
      });

      peerConnection.current = pc;

      // Add local stream to connection
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      // Handle remote stream
      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        setRemoteStream(remoteStream);
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc_ice_candidate', {
            callId,
            candidate: event.candidate
          });
        }
      };

      // Create and send offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('webrtc_offer', {
        callId,
        offer: pc.localDescription
      });

      setCallStatus('connected');

    } catch (error) {
      console.error('Error initializing call:', error);
      setCallStatus('failed');
    }
  };

  const cleanupCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    if (peerConnection.current) {
      peerConnection.current.close();
    }
  };

  const toggleMute = () => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  const endCall = async () => {
    try {
      await callAPI.endCall(callId);
      onCallEnd();
    } catch (error) {
      console.error('Error ending call:', error);
    }
  };

  return (
    <div className="call-interface">
      <div className="call-header">
        <h3>{isVideo ? 'Video Call' : 'Voice Call'}</h3>
        <div className="call-status">{callStatus}</div>
      </div>

      <div className="video-container">
        {/* Remote video */}
        <div className="remote-video">
          {isVideo ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{ width: '100%', height: '400px' }}
            />
          ) : (
            <div className="audio-call-placeholder">
              <div className="user-avatar">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div className="user-name">Remote User</div>
            </div>
          )}
        </div>

        {/* Local video (picture-in-picture) */}
        {isVideo && (
          <div className="local-video">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '150px', height: '100px' }}
            />
          </div>
        )}
      </div>

      <div className="call-controls">
        <button
          onClick={toggleMute}
          className={`control-btn ${isMuted ? 'active' : ''}`}
        >
          {isMuted ? '🎤❌' : '🎤'}
        </button>

        {isVideo && (
          <button
            onClick={toggleVideo}
            className={`control-btn ${isVideoOff ? 'active' : ''}`}
          >
            {isVideoOff ? '📹❌' : '📹'}
          </button>
        )}

        <button
          onClick={endCall}
          className="control-btn end-call"
        >
          📞❌
        </button>
      </div>
    </div>
  );
};

export default CallInterface;