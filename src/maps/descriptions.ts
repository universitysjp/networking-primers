import type { Scene, Station } from './scene';
import { dnRoutes, dnSignals, dnStations } from './dn-copy';

// Some lessons reuse a device name for different roles, e.g. Switch A in VLANs and SDN.
export function describeNetwork(id: string, scenes: Scene[]): Scene[] {
  const copy = dnStations[id]!;
  const annotate = (n: Station) => ({
    ...n,
    description: copy[`${n.name}:${n.note}`] ?? copy[n.name] ?? '',
  });
  return scenes.map((scene) => ({
    ...scene,
    nodes: scene.nodes.map(annotate),
    portrait: scene.portrait?.map(annotate),
  }));
}

export const linkDescriptions = {
  blocked: 'This link cannot carry user traffic in this step.',
  idle: 'This link connects the two stations but carries no traffic in this step.',
};

const stations: Record<string, string> = {
  // GSM and UMTS
  MS: 'The GSM phone uses its SIM to identify the subscriber.',
  'MS:Uplink': 'The phone sends its signal to the base station.',
  BTS: 'The GSM base station sends and receives radio signals for its cell.',
  'BTS:Downlink': 'The base station transmits back to the phone on a separate band.',
  'BTS:Neighbour': 'The same controller manages this nearby GSM cell.',
  'BTS:New cell': 'This base station takes over the call as the phone moves.',
  BSC: 'The controller assigns radio channels and manages handovers between its cells.',
  'BSC / PCU': 'The packet controller shares GSM timeslots among data users.',
  'MSC / VLR': 'The switch routes calls and keeps temporary records for nearby subscribers.',
  PSTN: 'The public telephone network carries the call beyond the mobile network.',
  HLR: 'The home register stores the subscriber’s profile and current location.',
  AuC: 'The authentication centre uses a secret key to check the subscriber’s identity.',
  EIR: 'The equipment register checks the phone’s identity against its device lists.',
  SGSN: 'This node tracks mobile users and manages their packet data sessions.',
  GGSN: 'This gateway routes mobile data between the packet network and the internet.',
  Internet: 'The public network connects users to online services.',
  'Internet:Public': 'The two sites use the public internet to carry their private tunnel.',
  'Internet:Servers': 'Internet servers provide the services the device connects to.',
  UE: 'The 3G handset uses its USIM and connects to a Node B over the air.',
  'UE:Handset': 'The LTE handset exchanges data and radio requests with the eNodeB.',
  'Node B': 'The 3G base station links the handset to the radio network controller.',
  'Node B:Second cell': 'A second base station lets the handset use two cells during handover.',
  'Node B:Scheduling': 'This base station decides when to send high-speed data to each handset.',
  RNC: 'The controller manages radio resources and decides when to switch cells.',
  'Serving RNC': 'This controller combines signals from multiple cells during handover.',
  'Drift RNC': 'This controller passes the second cell’s signal to the serving controller.',

  // LTE
  eNodeB: 'The LTE base station assigns radio resources and coordinates handovers.',
  'eNodeB:Neighbour': 'This nearby base station takes over the handset’s radio connection.',
  MME: 'This node manages paging, security and movement of idle handsets.',
  'S-GW': 'The serving gateway redirects user data when the handset changes cells.',
  HSS: 'This database holds subscriber information for the LTE core.',
  'PDN-GW': 'This gateway connects the LTE core to external IP networks.',
  PDN: 'This external network exchanges IP packets with the handset.',

  // 5G service vision
  Video: 'A video stream needs a high data rate to keep playback smooth.',
  'Radio node': 'This radio site serves devices with different data, power and delay needs.',
  Sensor: 'This device needs to send readings for a long time on one battery.',
  'Critical use': 'This service needs messages to arrive with very little delay.',
  Device: 'The device connects to a nearby cell over the air.',
  'Device:Wireless access': 'The device sends traffic over the air to the small cell.',
  'Device:D2D': 'This device sends data directly to another device.',
  Peer: 'This device receives data directly from its neighbour.',
  'Small cell': 'This short-range radio node adds capacity where many devices connect.',
  Macrocell: 'This radio node provides coverage across a wide area.',
  Relay: 'The relay passes traffic from small cells to central radio processing.',
  'Cloud-RAN': 'This site processes radio signals centrally for multiple radio units.',
  Aggregation: 'This network brings traffic from many radio sites together.',
  'Central site': 'This site hosts shared network functions and management systems.',
  SDN: 'Software coordinates network control from one logical point.',
  NFV: 'Virtual servers run network functions as software.',
  'NFV + SDN': 'NFV runs network functions on virtual servers, and SDN centralises control.',
  Services: 'Multiple tenants share network infrastructure to run their services.',
  RRU: 'The remote radio unit handles radio signals at the cell site.',
  OAM: 'These systems help operators run and manage the network.',
  '5G': 'The network supports fast video, low-power sensors and time-critical services.',
  'High throughput': 'Video services need a connection that carries lots of data each second.',
  'Low energy': 'Sensors need to keep sending readings on limited battery power.',
  'Low latency': 'Time-critical services need messages to arrive with very little delay.',

  // Spanning trees and VTP
  S1: 'This switch links S2 and S3, completing the triangle.',
  S2: 'This switch can reach S1 directly or through S3.',
  S3: 'This switch provides another path between S2 and S1.',
  'S1 · Root': 'S1 wins the root election because its bridge ID is the lowest.',
  PC1: 'This computer sends frames into the network through S2.',
  PC4: 'This computer can receive duplicate frames if both paths forward traffic.',
  'VLAN 2': 'Adding VLAN ID 2 to the base priority of 32768 gives 32770.',
  '802.1D': 'Classic spanning tree gives all VLANs one loop-free tree.',
  '802.1w': 'Rapid spanning tree restores forwarding faster after a change.',
  Server: 'The VTP server edits VLANs and advertises changes across the domain.',
  'Server:Version 1': 'This server uses VTP version 1 to advertise VLAN changes.',
  'Server:NVRAM': 'The server keeps the domain’s VLAN database across restarts.',
  Client: 'This switch learns VLANs from VTP updates and cannot edit them locally.',
  'Client:RAM': 'The client loses its VLAN list on restart and learns it again from updates.',
  Transparent: 'This switch forwards VTP updates but keeps its own VLAN settings.',
  'Transparent:NVRAM': 'This switch keeps its local VLANs across restarts and relays VTP updates.',

  // WAN
  Branch: 'The branch office connects its local network to headquarters over the WAN.',
  'Branch:Spoke': 'This branch reaches other sites through the hub.',
  'Branch:CPE': 'Equipment at the branch connects to one end of the leased line.',
  HQ: 'The headquarters network exchanges traffic with remote offices.',
  'HQ:CPE': 'Equipment at headquarters connects to the far end of the leased line.',
  Hub: 'The hub relays traffic between sites on separate spokes.',
  WAN: 'The provider’s network carries traffic between distant sites.',
  'WAN:Backbone': 'The provider’s main network carries traffic beyond the local office.',
  Router: 'The customer router sends framed data over the serial link.',
  'Router:Peer': 'The router at the far end responds to link setup requests.',
  DTE: 'The customer’s router sends data to the modem.',
  DCE: 'The modem puts the router’s data onto the local line.',
  CO: 'The provider’s central office connects local lines to the wider network.',
  Provider: 'The carrier supplies a dedicated line between the two offices.',
  'Site A': 'This branch sends traffic to the remote site over a private WAN.',
  'Site B': 'This remote site receives traffic from the branch.',
  'Frame Relay': 'This service connects sites through permanent virtual circuits.',
  MPLS: 'Provider routers use labels to decide where to send packets.',
  Satellite: 'The satellite relays traffic between ground terminals at distant sites.',
  'DSL modem': 'The modem sends data over the customer’s telephone line.',
  DSLAM: 'This unit combines many DSL lines into one fast link to the provider.',
  ISP: 'The service provider connects DSL customers to the internet.',
  'VPN gateway': 'The branch gateway encrypts traffic before it crosses the internet.',
  'VPN gateway:Site': 'This gateway ends the tunnel and passes traffic to the headquarters LAN.',
};

const switchRoles: Record<string, string> = {
  Root: 'Other switches use this bridge as the reference point for their paths.',
  'Root port': 'This switch uses its lowest-cost port to reach the root bridge.',
  '32769': 'This switch loses the root election because S1 has a lower bridge ID.',
  'VLAN 10 root': 'S1 is the root bridge for VLAN 10, so its tree leads here.',
  'VLAN 20 root': 'S3 is the root bridge for VLAN 20, so its tree leads here.',
  'Local · 2000': 'This switch keeps VLAN 2000 local while forwarding VTP updates.',
  'Revision 6': 'This client has learned revision 6 of the domain’s VLAN database.',
};

export function describeStation({ name, note, description }: Station): string {
  if (description !== undefined) return description;
  if (/^S[123]$/.test(name)) {
    return switchRoles[note] ?? stations[note] ?? stations[name]!;
  }
  return stations[`${name}:${note}`] ?? stations[name] ?? '';
}

const signals: Record<string, string> = {
  Um: 'The GSM phone and base station exchange signals over the air.',
  Abis: 'This link connects a GSM base station to its controller.',
  A: 'This interface connects the GSM radio controller to the call switch.',
  Voice: 'A dedicated circuit carries the call.',
  '890–915 MHz': 'The GSM phone transmits to the base station in this band.',
  '935–960 MHz': 'The GSM base station transmits to the phone in this band.',
  RAND: 'The network sends a random challenge to the SIM.',
  SRES: 'The SIM returns its answer for the network to check.',
  Report: 'The phone reports signal measurements to help the network choose a cell.',
  Handover: 'The call moves to a new cell as the phone travels.',
  Gb: 'This link carries packet data from the radio controller to the SGSN.',
  'Gn / GTP': 'GTP tunnels user packets between the SGSN and GGSN over Gn.',
  Gn: 'This link carries packets between the SGSN and GGSN.',
  IP: 'Internet Protocol carries data in packets between networks.',
  Uu: 'The 3G handset exchanges radio signals with Node B.',
  Iub: 'This interface links Node B to its radio network controller.',
  Iur: 'This link lets radio controllers share traffic during handover.',
  'Iu-CS': 'This link carries calls from the radio controller to the voice switch.',
  'Iu-PS': 'This link carries data from the radio controller to the packet network.',
  Packets: 'The SGSN passes user data to the internet gateway in packets.',
  WCDMA: 'Different codes let users share the same wide radio channel.',
  '5 MHz': 'Each WCDMA carrier spans five megahertz of spectrum.',
  HSDPA: 'Node B schedules fast downloads to the handset.',
  HSUPA: 'The handset sends data to Node B at higher upload speeds.',
  Uplink: 'Traffic travels from the user side toward the network.',
  'User data': 'These packets carry the handset’s traffic through the serving gateway.',
  Control: 'These messages tell network nodes how to manage connections.',
  Radio: 'The handset communicates with the LTE base station over the air.',
  OFDMA: 'The base station splits downlink frequencies among users.',
  'SC-FDMA': 'This uplink method keeps peak transmit power closer to the average.',
  Preamble: 'The handset sends a short signal so the base station can measure timing.',
  'Timing advance': 'The base station tells the handset how much earlier to transmit.',
  'Identity + data': 'The handset sends its identity and data in the assigned slot.',
  'Identity echo': 'The base station repeats the identity of the handset that won access.',
  SR: 'The handset sends one bit to ask for uplink resources.',
  Resource: 'The first allocation lets the handset report how much data is waiting.',
  'Buffer status': 'The handset reports how much data it has queued to send.',
  Grant: 'The base station assigns resources for the handset to send its data.',
  Paging: 'The network asks base stations to find an idle handset.',
  X2: 'Neighbouring LTE base stations use this link to agree on a handover.',
  Access: 'The device establishes a radio link with the cell.',
  Video: 'Streaming video needs a high data rate.',
  Sensor: 'A sensor sends readings while conserving battery power.',
  'Low latency': 'Time-critical messages need to reach their destination quickly.',
  D2D: 'Two nearby devices exchange data directly.',
  Wireless: 'Radio links carry traffic between remote radio units.',
  Wired: 'A cable carries traffic from the relay to central radio processing.',
  Fronthaul: 'This link carries signals from remote radio units to central processing.',
  Backhaul: 'Wired links carry traffic from Cloud-RAN through aggregation to the central site.',
  Aggregation: 'Traffic from several areas travels together toward the central site.',
  Coverage: 'Low frequencies help signals reach rural areas and deep inside buildings.',
  Capacity: 'Wide channels above 6 GHz let small cells carry more data.',
  'High throughput': 'A fast connection carries the large volume of data video needs.',
  'Low energy': 'Low power use helps battery-operated sensors last longer.',

  'Trunk 1': 'This trunk connects S2 directly to S1.',
  Backup: 'The path through S3 can carry traffic if the direct link fails.',
  Frame: 'An Ethernet frame can keep circulating because it has no hop limit.',
  Copy: 'A duplicate of the same frame travels along another path.',
  Broadcast: 'The sender addresses this frame to everyone in the broadcast domain.',
  Flood: 'The switch sends copies out every eligible port except the one it arrived on.',
  Unicast: 'PC1 addresses this frame to PC4 alone.',
  Forward: 'The switch passes the message on to the next device.',
  BPDU: 'Switches exchange root IDs and path costs to build a loop-free tree.',
  'To root': 'The switch follows its lowest-cost path to the root bridge.',
  'Cost 19': 'This 100 Mb/s link adds 19 to the path cost.',
  'Total 38': 'Two links costing 19 each make this path cost 38.',
  'S2 root': 'S3 advertises S2 as the root after comparing bridge IDs.',
  CST: 'All VLANs share one spanning tree.',
  'VLAN 10': 'Traffic on VLAN 10 follows the tree rooted at S1.',
  'VLAN 20': 'Traffic on VLAN 20 follows the tree rooted at S3.',
  Edge: 'A port connected to a host can start forwarding immediately.',
  'VLAN tag': 'The tag identifies which VLAN a frame belongs to on the trunk.',
  VTP: 'Switches share VLAN configuration changes across a domain.',
  'VLAN 30': 'The server announces the new Accounting VLAN to the other switches.',
  Advert: 'A VTP switch announces VLAN information to its neighbours.',
  Summary: 'The server announces the domain name and current revision number.',
  Request: 'The client asks for details of the advertised VLANs.',
  Subset: 'The server sends the VLAN details the client requested.',
  'Domain: CCNA': 'The domain name identifies which switches share these VLAN updates.',
  '10 · 20 · 30': 'The update lists VLANs 10, 20 and 30 for the domain.',
  'Delete 30': 'The server tells clients to remove VLAN 30.',
  'Revision 6': 'The number identifies this version of the domain’s VLAN database.',
  Relearn: 'After restarting, the client rebuilds its VLAN list from advertisements.',

  Data: 'The customer’s traffic travels over the provider’s network.',
  'To hub': 'A spoke sends traffic to the hub to reach another site.',
  'To HQ': 'The hub forwards branch traffic to headquarters.',
  'To branch': 'The hub forwards traffic to the remote branch.',
  'Local loop': 'This line connects the customer’s modem to the provider’s central office.',
  'Toll network': 'The provider carries traffic from the central office into its backbone.',
  Circuit: 'The network reserves an end-to-end path before data flows.',
  Packet: 'Packets share network links with other traffic.',
  'T1 / E1': 'A dedicated line carries 1.544 Mb/s on T1 or 2.048 Mb/s on E1.',
  DLCI: 'This number identifies a Frame Relay virtual circuit.',
  Label: 'An MPLS router reads the label to choose the next hop.',
  VSAT: 'A small ground terminal exchanges data through a satellite.',
  DSL: 'The modem sends broadband data over an existing telephone line.',
  'TCP/IP': 'Computers send ordinary IP traffic on the local network.',
  Tunnel: 'The gateways carry encrypted traffic across the public internet.',
  HDLC: 'HDLC wraps data in frames for a synchronous serial link.',
  PPP: 'Point-to-Point Protocol carries network packets over a direct link.',
  LCP: 'The routers negotiate settings to bring up the PPP link.',
  'Configure-Ack': 'The other router accepts the proposed link settings.',
  NCP: 'The routers configure a network protocol such as IP for the PPP link.',
  VPN: 'A private tunnel connects the two sites across the internet.',
};

export function describeSignal(label: string): string {
  return dnSignals[label] ?? signals[label] ?? '';
}

const pairedSignals: Record<string, string> = {
  'Preamble|Identity + data': 'The handset sends a timing signal, then its identity and data.',
  'Timing advance|Identity echo':
    'The base station corrects uplink timing, then confirms which handset won access.',
  'SR|Buffer status': 'The handset asks to transmit, then reports how much data is waiting.',
  'Resource|Grant': 'The base station first makes room for a queue report, then for the data.',
  'Frame|Copy': 'Two copies of the same Ethernet frame can reach the destination.',
  'CST|VLAN 10': 'All VLANs share one tree under CST, while VLAN 10 has its own tree under PVST+.',
  'VLAN tag|VTP':
    'A tag identifies a frame’s VLAN, while VTP shares VLAN settings between switches.',
  'Summary|Subset': 'The server announces the revision number, then sends the VLAN details.',
  'Circuit|Packet':
    'Circuit switching reserves a path, while packet switching lets traffic share links.',
  'HDLC|PPP': 'HDLC and PPP are two ways to frame data on a serial link.',
  'LCP|NCP': 'LCP sets up the link, then NCP configures a network protocol such as IP.',
  'Configure-Ack|PPP': 'The router accepts the link settings before PPP carries network packets.',
};

export function describeRoute(labels: string[]): string {
  const key = labels.join('|');
  return dnRoutes[key] ?? pairedSignals[key] ?? describeSignal(labels[0] ?? '');
}
